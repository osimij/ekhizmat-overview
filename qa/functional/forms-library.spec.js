import { test, expect } from '@playwright/test';

const open = (page) => page.goto('/admin/forms.html?lang=ru&theme=light');
const list = (page) => page.getByRole('list', { name: 'Формы заявлений' });
const rows = (page) => list(page).getByRole('listitem');
const filter = (page, name) => page.getByRole('radio', { name, exact: true });
const menu = (page) =>
  rows(page)
    .first()
    .getByRole('button', { name: /Действия/ });

test('Forms registry highlights its navigation row and has a medium title', async ({ page }) => {
  await open(page);
  const selected = page.locator('aside [aria-current=page]');
  await expect(selected).toHaveText('Формы');
  await expect(selected).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('h1')).toHaveCSS('font-weight', '500');
});

test('Forms status filters and full text search compose and reset', async ({ page }) => {
  await open(page);
  const search = page.getByPlaceholder('Поиск формы по названию или коду...');
  await filter(page, 'Черновики').click();
  await expect(filter(page, 'Черновики')).toHaveAttribute('aria-checked', 'true');
  const title = await list(page).getByRole('link').first().innerText();
  await search.fill('нет такой формы 1937');
  await expect(page.getByText('Формы не найдены')).toBeVisible();
  await search.fill(title);
  await expect(rows(page).first()).toContainText(title);
  await search.clear();
  await filter(page, 'Все').click();
  await expect(rows(page)).toHaveCount(20);
});

test('Forms registry exposes each of the four mutually exclusive filters', async ({ page }) => {
  await open(page);
  for (const name of ['Опубликованные', 'Черновики', 'Архив', 'Все']) {
    await filter(page, name).click();
    await expect(page.locator('main [role=radio][aria-checked=true]')).toHaveText(name);
  }
});

test('An existing form opens the selected record in the full-screen editor', async ({ page }) => {
  await open(page);
  const link = list(page).getByRole('link').first();
  const title = await link.innerText();
  await link.click();
  await expect(page).toHaveURL(/forms\/builder\?form=/);
  await expect(page.locator('header')).toContainText(title);
  await page.getByRole('button', { name: 'Назад к формам' }).click();
  await expect(list(page)).toBeVisible();
});

test('Published forms open with version status and preview mode', async ({ page }) => {
  await open(page);
  await filter(page, 'Опубликованные').click();
  await list(page).getByRole('link').first().click();
  await expect(page.locator('header')).toContainText('Опубликована');
  await page.getByRole('button', { name: 'Предпросмотр' }).click();
  await expect(page.getByText(/Так форму увидит гражданин/)).toBeVisible();
});

test('Form version metadata stays aligned across rows', async ({ page }) => {
  await open(page);
  const cells = list(page).getByText(/^Версия /);
  await expect(cells.first()).toBeVisible();
  const offsets = await cells.evaluateAll((es) => es.map((e) => e.getBoundingClientRect().left));
  expect(offsets.length).toBeGreaterThan(1);
  expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThanOrEqual(1);
});

test('Form row actions are right aligned and have usable target sizes', async ({ page }) => {
  await open(page);
  const buttons = list(page).getByRole('button', { name: /Действия/ });
  await expect(buttons.first()).toBeVisible();
  const boxes = await buttons.evaluateAll((es) => es.map((e) => e.getBoundingClientRect()));
  for (const box of boxes) {
    expect(box.right).toBeCloseTo(boxes[0].right, 0);
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
  }
});

test('Duplicating and deleting an independent form leaves the original intact', async ({ page }) => {
  await open(page);
  const original = await list(page).getByRole('link').first().innerText();
  await menu(page).click();
  await page.getByText('Дублировать', { exact: true }).click();
  await expect(page.locator('main')).toContainText('Всего: 27');
  await rows(page)
    .filter({ hasText: '(копия)' })
    .getByRole('button', { name: /Действия/ })
    .click();
  await page.getByText('Удалить', { exact: true }).click();
  await page.getByRole('button', { name: 'Удалить форму' }).click();
  await expect(page.locator('main')).toContainText('Всего: 26');
  await expect(list(page).getByRole('link').first()).toHaveText(original);
});

test('A new form accepts a field and supports undo and redo without a service', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: 'Новая форма' }).click();
  const fields = page.locator('[id^=fb-field-]');
  const palette = page.locator('button[draggable=true]').first();
  await expect(palette).toBeVisible();
  const before = await fields.count();
  await palette.click();
  await expect(fields).toHaveCount(before + 1);
  await page.getByRole('button', { name: 'Отменить', exact: true }).first().click();
  await expect(fields).toHaveCount(before);
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(fields).toHaveCount(before + 1);
});

test('Publishing a new form version leaves a live service on its previous form', async ({ page }) => {
  await page.goto('/admin/?lang=ru&login=approver.demo');
  await page.locator('[data-key="JUS-B:2"]').click();
  await page.locator('[data-op=approve]').click();
  await page.keyboard.press('Escape');
  await page.locator('[data-lc-role]').selectOption('publisher');
  await page.locator('[data-key="JUS-B:2"]').click();
  await page.locator('[data-op=publish]').click();
  await page.locator('[data-op=confirm]').click();
  await page.keyboard.press('Escape');
  await page.locator('[data-key="JUS-01:1"]').click();
  await expect(page.locator('.dash-dialog [data-key="JUS-B:1"]')).toBeVisible();
});
