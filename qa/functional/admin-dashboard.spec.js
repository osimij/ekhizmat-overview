import { test, expect } from '@playwright/test';

const start = (page, role = 'admin') => page.goto('/admin/?lang=ru&theme=light&login=' + role + '.demo');
const op = (page, action, key) => page.locator(`[data-op="${action}"]${key ? '[data-key="' + key + '"]' : ''}`);
const select = (page, role) => page.locator('[data-lc-role]').selectOption(role);
const close = async (page) => {
  await page.keyboard.press('Escape');
  await expect(page.locator('.dash-dialog')).toHaveCount(0);
};
const metric = (page, key) => page.locator('[data-metric-status="' + key + '"] .big');

test('overview aligns wrapped metric labels and shows acceptance against the full catalogue', async ({ page }) => {
  await start(page);
  const cards = page.locator('[data-metric-status]');
  await expect(cards).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 960, 390]) {
    await page.setViewportSize({ width, height: 650 });
    const bounds = await cards.evaluateAll(items => items.map(card => {
      const box = card.getBoundingClientRect();
      const label = card.lastElementChild.getBoundingClientRect();
      return { height: box.height, inset: box.bottom - label.bottom, lines: label.height };
    }));
    expect(new Set(bounds.map(b => b.height)).size).toBe(1);
    expect(new Set(bounds.map(b => b.inset)).size).toBe(1);
    if (width === 1440) expect(new Set(bounds.map(b => b.lines)).size).toBeGreaterThan(1);
  }
  const progress = page.getByRole('progressbar', { name: /Принято и доступно/ });
  await expect(progress).toHaveJSProperty('value', 18);
  await expect(progress).toHaveJSProperty('max', 927);
  await expect(progress).toHaveAccessibleDescription(/881.*95 %/);
  await expect(page.locator('section:has(progress)')).toContainText('1,9 %');
});

test('application period changes the activity totals and leaves the live workload intact', async ({ page }) => {
  await start(page);
  const activity = page.getByRole('group', { name: '7 дней' });
  const workload = page.getByRole('group', { name: 'На текущий момент' });
  await expect(activity.getByRole('button')).toHaveText([/Подано.*84/, /Выдан результат.*68/, /Отклонено.*20/]);
  await expect(workload.getByRole('button')).toHaveText([/Сейчас в работе.*72/, /Из них просрочено.*4/]);
  await page.locator('[data-filter=period]').selectOption('day');
  await expect(page.getByRole('group', { name: 'Сегодня' }).getByRole('button')).toHaveText([
    /Подано.*12/, /Выдан результат.*24/, /Отклонено.*4/,
  ]);
  await expect(workload.getByRole('button')).toHaveText([/Сейчас в работе.*72/, /Из них просрочено.*4/]);
  await op(page, 'apps', 'submitted').click();
  await expect(page.locator('.dash-dialog h2')).toContainText('Подано · 12');
});

test('version totals open the records in each stage and follow both filters', async ({ page }) => {
  await start(page);
  const stages = page.getByRole('group', { name: 'Этапы подготовки' });
  const records = page.locator('.dash-dialog [data-op=version]');
  await expect(stages.getByRole('button')).toHaveText([/Черновик.*14/, /На согласовании.*6/, /Согласована.*3/]);
  await expect(op(page, 'stage', 'preparing')).toContainText('23');
  await expect(op(page, 'stage', 'published')).toContainText('32');

  await page.locator('[data-filter=type]').selectOption('form');
  for (const [key, count] of Object.entries({ draft: 1, review: 3, approved: 1, preparing: 5, published: 4 })) {
    const button = op(page, 'stage', key);
    await expect(button).toContainText(String(count));
    await button.click();
    await expect(records).toHaveCount(count);
    if (key === 'preparing') await expect(records.filter({ hasText: 'На согласовании' })).toHaveCount(3);
    await close(page);
  }
  await page.locator('[data-filter=agency]').selectOption('MIA');
  await expect(op(page, 'stage', 'preparing')).toContainText('0');
  await expect(op(page, 'stage', 'published')).toContainText('1');
  await op(page, 'stage', 'preparing').click();
  await expect(page.locator('.dash-dialog')).toContainText('Ничего не найдено');
});

test('catalogue cards open the same services and incident recovery preserves publication', async ({ page }) => {
  await start(page);
  await expect(page.locator('[data-metric-status] .big')).toHaveText(['38', '24', '20', '2', '1', '1']);
  for (const key of ['total', 'published', 'ok', 'limited', 'unknown', 'down']) {
    const n = Number(await metric(page, key).innerText());
    await metric(page, key).click();
    await expect(page.locator('.dash-dialog [data-op=service]')).toHaveCount(n);
    if (key !== 'down') await close(page);
  }
  await page.locator('.dash-dialog [data-op=service]').click();
  await expect(page.locator('.dash-dialog')).toContainText('Последняя проверка');
  await expect(page.locator('.dash-dialog')).toContainText('Нет ответа от реестра ЗАГС');
  await op(page, 'recover').click();
  await expect(metric(page, 'ok')).toHaveText('21');
  await expect(metric(page, 'published')).toHaveText('24');
  await expect(metric(page, 'down')).toHaveText('0');
  await close(page);
  await page.locator('[data-filter=agency]').selectOption('MIA');
  await expect(metric(page, 'published')).toHaveText('6');
  await op(page, 'catalog', 'limited.MIA').click();
  await expect(page.locator('.dash-dialog [data-op=service]')).toHaveCount(1);
  await close(page);
  await page.locator('[data-filter=period]').selectOption('day');
  await expect(op(page, 'apps', 'late')).toContainText('1');
  await op(page, 'apps', 'late').click();
  await expect(page.locator('.dash-dialog')).toContainText('6 ч');
  await close(page);
  await page.reload();
  await expect(page.locator('[data-filter=agency]')).toHaveValue('MIA');
  await expect(page.locator('[data-filter=period]')).toHaveValue('day');
});

test('return, read, approve, publish and resubmit keep independent version queues', async ({ page }) => {
  await start(page, 'approver');
  await expect(page.locator('[data-lc-role]')).toHaveCount(1);
  await expect(page.getByRole('tab')).toHaveText(['Все · 6', 'Услуги · 1', 'Формы · 3', 'Процессы BPMN · 2']);
  await op(page, 'tab', 'form').click();
  await expect(page.locator('#dashQueue [role=listitem]')).toHaveCount(3);
  await op(page, 'version', 'JUS-A:1').click();
  await expect(op(page, 'publish')).toHaveCount(0);
  await op(page, 'return').click();
  await page.locator('[name=reason]').fill('  ');
  await expect(op(page, 'confirm')).toBeDisabled();
  await page.locator('[name=reason]').fill('Уточните место рождения');
  await op(page, 'confirm').click();
  await expect(op(page, 'tab', 'form')).toHaveText('Формы · 2');
  await expect(op(page, 'tab', 'all')).toHaveText('Все · 5');
  await close(page);
  await select(page, 'editor');
  await expect(op(page, 'work', 'returned').locator('.big')).toHaveText('1');
  await expect(page.locator('#dashboardBell')).toHaveText('1');
  await page.locator('#dashboardBell').click();
  await op(page, 'read').click();
  await expect(page.locator('#dashboardBell')).toHaveText('');
  await expect(page.locator('.dash-dialog')).toContainText('Уточните место рождения');
  await expect(op(page, 'work', 'returned').locator('.big')).toHaveText('1');
  await close(page);
  await select(page, 'approver');
  await op(page, 'version', 'JUS-B:2').click();
  await expect(page.locator('.dash-dialog')).toContainText('Адрес регистрации');
  await op(page, 'approve').click();
  await expect(op(page, 'tab', 'form')).toHaveText('Формы · 1');
  await expect(op(page, 'tab', 'all')).toHaveText('Все · 4');
  await close(page);
  await select(page, 'publisher');
  await expect(op(page, 'tab', 'form')).toHaveText('Формы · 2');
  await op(page, 'version', 'JUS-B:2').click();
  await op(page, 'publish').click();
  await expect(page.locator('.dash-dialog h2')).toContainText('Заявление на регистрацию · v2');
  await op(page, 'confirm').click();
  await expect(op(page, 'tab', 'form')).toHaveText('Формы · 1');
  await close(page);
  await select(page, 'admin');
  await expect(metric(page, 'published')).toHaveText('24');
  await op(page, 'service', 'JUS-01').click();
  await page.locator('.dash-dialog [data-key="JUS-01:1"]').click();
  await expect(page.locator('.dash-dialog')).toContainText('Заявление на регистрацию · v1');
  await expect(op(page, 'retire')).toHaveCount(0);
  await close(page);
  await select(page, 'editor');
  await op(page, 'version', 'JUS-A:1').first().click();
  await page.locator('[name=item]').last().fill('Место рождения ребёнка');
  await op(page, 'submit').click();
  await expect(op(page, 'work', 'returned').locator('.big')).toHaveText('0');
  await close(page);
  await select(page, 'approver');
  await expect(op(page, 'tab', 'all')).toHaveText('Все · 5');
  await expect(op(page, 'tab', 'form')).toHaveText('Формы · 2');
  await expect(op(page, 'version', 'JUS-A:1')).toHaveCount(1);
  await op(page, 'version', 'JUS-A:1').click();
  await expect(page.locator('.dash-dialog')).toContainText('Уточните место рождения');
  await expect(page.locator('.dash-dialog')).toContainText('Место рождения ребёнка');
});

test('a blocked release cannot publish and a revised approval cannot be reused', async ({ page }) => {
  await start(page, 'publisher');
  await op(page, 'version', 'JUS-08:1').click();
  await expect(page.locator('.dash-dialog')).toContainText('Нужна опубликованная версия');
  await expect(op(page, 'publish')).toHaveCount(0);
  await close(page);
  await select(page, 'editor');
  await op(page, 'version', 'JUS-D:1').click();
  await op(page, 'revise').click();
  await op(page, 'confirm').click();
  await expect(page.locator('.dash-dialog h2')).toContainText('v2');
  await close(page);
  await select(page, 'publisher');
  await expect(op(page, 'version', 'JUS-D:1')).toHaveCount(0);
  await page.locator('#dashboardBell').click();
  await op(page, 'read').filter({ hasText: 'Данные представителя' }).click();
  await expect(page.locator('.dash-dialog')).toContainText('Версия изменилась после согласования');
  await expect(op(page, 'publish')).toHaveCount(0);
});

test('account creation shows local field errors and only administrators have access', async ({ page }) => {
  await start(page);
  await op(page, 'accounts').click();
  await op(page, 'newAccount').click();
  await page.locator('[name=name]').fill('Тест Демо');
  await page.locator('[name=staff]').fill('1001');
  await page.locator('[name=login]').fill('admin.demo');
  await op(page, 'account').click();
  await expect(page.locator('#dashFieldError')).toContainText('Логин уже занят');
  await page.locator('[name=login]').fill('sample.demo');
  await page.locator('[name=name]').fill('Аброр Каримов');
  await op(page, 'account').click();
  await expect(page.locator('#dashFieldError')).toContainText('Несовместимые полномочия');
  await page.locator('[name=name]').fill('Тест Демо');
  await page.locator('[name=staff]').fill('1005');
  await op(page, 'account').click();
  await expect(page.locator('.dash-dialog')).toContainText('Учётная запись создана');
  await close(page);
  await select(page, 'editor');
  await expect(op(page, 'accounts')).toHaveCount(0);
  await op(page, 'new', 'form').click();
  await page.locator('[name=name]').fill('Тест формы');
  await page.locator('[name=item]').first().fill('Фамилия');
  await page.locator('[name=item]').last().fill('Имя');
  await op(page, 'create').click();
  await op(page, 'delete').click();
  await op(page, 'confirm').click();
  await expect(page.locator('.dash-dialog')).toHaveCount(0);
  await expect(page.locator('#adminDashboard')).not.toContainText('Тест формы');
});

test('other open overview tabs observe a decision and disable a second decision', async ({ page, context }) => {
  const other = await context.newPage();
  await start(page, 'approver');
  await start(other, 'approver');
  for (const tab of [page, other]) await op(tab, 'version', 'JUS-P:2').click();
  await op(page, 'approve').click();
  await expect(other.locator('.dash-dialog')).toContainText('Состояние изменилось');
  await expect(op(other, 'approve')).toHaveCount(0);
  await expect(op(other, 'tab', 'all')).toHaveText('Все · 5');
});

test('publishing a revised service changes its binding and waits for new monitoring evidence', async ({ page }) => {
  await start(page, 'approver');
  const publish = async (key) => {
    await select(page, 'approver');
    await op(page, 'version', key).click();
    await op(page, 'approve').click();
    await expect(op(page, 'approve')).toHaveCount(0);
    await close(page);
    await select(page, 'publisher');
    await op(page, 'version', key).click();
    await op(page, 'publish').click();
    await op(page, 'confirm').click();
    await expect(op(page, 'confirm')).toHaveCount(0);
    await close(page);
  };
  await publish('JUS-B:2');
  await select(page, 'editor');
  await op(page, 'version', 'JUS-01:2').click();
  await expect(page.locator('[name=form]')).toHaveValue('JUS-B:1');
  await page.locator('[name=form]').selectOption('JUS-B:2');
  await op(page, 'save').click();
  await expect(page.locator('.dash-dialog [role=status]')).toContainText('Сохранено');
  await op(page, 'submit').click();
  await expect(op(page, 'submit')).toHaveCount(0);
  await close(page);
  await publish('JUS-01:2');
  await select(page, 'admin');
  await expect(page.locator('[data-metric-status] .big')).toHaveText(['38', '24', '20', '2', '0', '2']);
  await select(page, 'publisher');
  await op(page, 'version', 'JUS-01:2').click();
  await expect(page.locator('.dash-dialog')).toContainText('Заявление на регистрацию · v2');
  await op(page, 'retire').click();
  await expect(page.locator('.dash-dialog')).toContainText('Ранее поданные заявления');
  await op(page, 'confirm').click();
  await expect(op(page, 'confirm')).toHaveCount(0);
  await close(page);
  await select(page, 'admin');
  await expect(metric(page, 'published')).toHaveText('23');
  await expect(metric(page, 'total')).toHaveText('38');
});

test('an old notification cannot reveal a version outside the new scope', async ({ page }) => {
  await start(page, 'approver');
  await page.locator('#dashboardBell').click();
  await op(page, 'read').filter({ hasText: 'Доступ ограничен' }).click();
  await expect(page.locator('.dash-dialog h2')).toHaveText('Доступ ограничен');
  await expect(page.locator('.dash-dialog')).not.toContainText('Замена ID-карты');
  await expect(op(page, 'approve')).toHaveCount(0);
});

test('the overview registry keeps agency, search, and details in sync', async ({ page }) => {
  await start(page);
  await page.locator('[data-filter=agency]').selectOption('MIA');
  await page.getByRole('link', { name: 'Реестр услуг' }).click();
  const rows = page.getByRole('listitem');
  await expect(rows).toHaveCount(9);
  await page.getByPlaceholder('Поиск услуги, ведомства или кода...').fill('MIA-01');
  await expect(rows).toHaveCount(1);
  await rows.first().getByRole('button').click();
  await expect(page.getByRole('dialog')).toContainText('Замена ID-карты');
  await close(page);
  await expect(rows).toHaveCount(1);
  await page.goBack();
  await expect(page.locator('[data-filter=agency]')).toHaveValue('MIA');
  await expect(metric(page, 'total')).toHaveText('9');
});

test('overview survives a trip to a redesign screen with the same role and decision', async ({ page }) => {
  await start(page, 'approver');
  await op(page, 'version', 'JUS-B:2').click();
  await op(page, 'approve').click();
  await close(page);
  await page.locator('aside a[href="/admin/document-templates"]').click();
  await expect(page).toHaveURL(/document-templates/);
  await page.locator('aside nav a[href="/admin"]').or(page.locator('aside nav a[href="/admin/"]')).click();
  await expect(page.locator('[data-lc-role]')).toHaveValue('approver');
  await expect(op(page, 'tab', 'all')).toHaveText('Все · 5');
  await expect(op(page, 'version', 'JUS-B:2')).toHaveCount(0);
});

test('attention rows use the full desktop width and keep each incident readable on phones', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  const list = page.getByRole('list', { name: 'Требуют внимания' });
  const row = list.getByRole('listitem').first();
  const status = row.getByText('Недоступна', { exact: true });
  const cause = row.getByText('Нет ответа от реестра ЗАГС');
  const time = row.getByText(/Начало сбоя/);
  await expect(cause).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const bounds = await row.boundingBox();
  const state = await status.boundingBox();
  const reason = await cause.boundingBox();
  const clock = await time.boundingBox();
  expect(state.x - bounds.x).toBeLessThan(bounds.width * 0.4);
  expect(state.x + state.width).toBeLessThan(reason.x);
  expect(reason.x + reason.width).toBeLessThan(clock.x);
  await expect(row).toContainText('Затронуто заявлений · 14');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => row.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  await row.getByRole('button').click();
  await expect(page.getByRole('dialog')).toContainText('Нет ответа от реестра ЗАГС');
});
