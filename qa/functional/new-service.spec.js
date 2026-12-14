import { test, expect } from '@playwright/test';

const open = (page) => page.goto('/admin/new-service.html?lang=ru&theme=light');
const next = (page) => page.getByRole('button', { name: 'Продолжить' });
async function details(page) {
  await open(page);
  await next(page).click();
  await expect(page.getByRole('radio', { name: 'Общий процесс' })).toBeChecked();
  await next(page).click();
  await expect(next(page)).toBeDisabled();
  await page.locator('#service-name').click();
  await page.getByPlaceholder('Поиск по названию или коду...').fill('000102');
  await page.getByRole('option', { name: /000102/ }).click();
}

test('Service creation distinguishes a blank draft, template preview and unavailable copying', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('radio', { name: 'С нуля' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Копия существующей услуги' })).toBeDisabled();
  await page.getByRole('radio', { name: 'Из готового шаблона' }).check();
  await expect(next(page)).toHaveCount(0);
  await expect(page.locator('main')).toContainText('регистрация брака');
  await page.getByRole('radio', { name: 'С нуля' }).check();
  await expect(next(page)).toBeEnabled();
});

test('Blank service builder does not show another service’s read-only content', async ({ page }) => {
  await page.goto('/admin/services/builder?new=1');
  await expect(page.getByRole('button', { name: 'Отменить', exact: true })).toBeDisabled();
  await expect(page.locator('header')).toContainText('Черновик');
  await expect(page.locator('main')).not.toContainText('Данные жениха');
  await page.goto('/admin/services/builder?serviceId=svc-000046');
  await expect(page.locator('header')).toContainText('Только просмотр');
  await expect(page.locator('main')).toContainText('Данные жениха');
});

test('Agency and category come from the selected service code', async ({ page }) => {
  await details(page);
  await expect(page.locator('main')).toContainText('Министерство внутренних дел');
  await expect(page.locator('main')).toContainText('Категория услуги');
  await next(page).click();
  await expect(page.locator('main')).toContainText('Выдача паспорта');
  await page.getByRole('button', { name: 'Назад', exact: true }).click();
  await expect(page.locator('#service-name')).toContainText('000102');
});

test('Saving a service adds a draft to the supplied registry and prevents a duplicate', async ({ page }) => {
  await details(page);
  await next(page).click();
  await page.getByRole('button', { name: 'Сохранить как черновик' }).click();
  const registry = page.getByRole('list', { name: 'Реестр услуг' });
  const row = registry.getByRole('listitem').first();
  await expect(row).toContainText('000102');
  await expect(row.locator('[aria-label^="Черновик"]')).toBeVisible();
  await page.getByRole('link', { name: 'Новая услуга' }).click();
  await next(page).click();
  await next(page).click();
  await page.locator('#service-name').click();
  await page.getByRole('option', { name: /000102/ }).click();
  await next(page).click();
  await page.getByRole('button', { name: 'Сохранить как черновик' }).click();
  await expect(page.locator('main')).toContainText(/уже/);
});

test('The final wizard step offers a route to the new form builder', async ({ page }) => {
  await details(page);
  await next(page).click();
  await page.getByRole('button', { name: 'Создать форму' }).click();
  await expect(page).toHaveURL(/forms\/builder\?new=1/);
  await expect(page.getByRole('navigation', { name: 'Шаги формы' })).toBeVisible();
});

test('Changing the service process updates the checked choice and highlighted surface', async ({ page }) => {
  await open(page);
  await next(page).click();
  const choices = page.locator('main label.choice');
  await choices.nth(1).click();
  await expect(choices.first().locator('input')).not.toBeChecked();
  await expect(choices.nth(1).locator('input')).toBeChecked();
  const colors = await choices.evaluateAll((labels) =>
    labels.slice(0, 2).map((l) => getComputedStyle(l).backgroundColor),
  );
  expect(colors[1]).not.toBe(colors[0]);
});
