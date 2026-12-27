import { test, expect } from '@playwright/test';
import { GROUPS } from '../../apps/tson/js/states.js';

const open = (page, id, extra = '') => page.goto(`/tson/?state=${id}&lang=ru&theme=light${extra}`);
const settled = page => page.waitForFunction(() => ['ready', 'failed'].includes(document.documentElement.dataset.state));

// The scripts in states.js press the same buttons as the operator, so a renamed
// button or a changed flow shows up here as a state that no longer opens.
for (const group of GROUPS) {
  test(`TSON states: ${group.id} — every listed state opens`, async ({ page }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const item of group.states) {
      await page.setViewportSize({ width: item.width || 1440, height: 900 });
      await open(page, item.id);
      await settled(page);
      expect.soft(await page.evaluate(() => document.documentElement.dataset.state), item.id).toBe('ready');
    }
    expect(errors).toEqual([]);
  });
}

test('TSON demo panel shows only the states of the screen on view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });   // the panel docks from 1400 px
  await open(page, 'queue-empty', '&dev=1');
  await settled(page);
  const demo = page.locator('.demo');
  const title = demo.locator('.demo__title');
  await expect(title).toHaveText('Смена и очередь');
  await expect(demo.locator('[aria-current]')).toHaveText('Очередь пуста');
  await expect(demo.getByRole('link', { name: 'Ошибки в полях' })).toHaveCount(0);
  // On a desktop the panel stands beside the workstation, not over its window.
  const edge = await page.locator('.s-window').evaluate(el => el.getBoundingClientRect().right);
  expect(edge).toBeLessThanOrEqual(await demo.evaluate(el => el.getBoundingClientRect().left));

  // A state opens from the panel, which stays open and follows the new screen.
  await demo.getByRole('button', { name: 'Начать приём', exact: true }).click();
  await expect(title).toHaveText('Поиск и вход гражданина');
  await demo.getByRole('link', { name: 'Код из SMS', exact: true }).click();
  await expect(page.locator('.otp__cell').first()).toBeVisible();
  await expect(demo.locator('[aria-current]')).toHaveText('Код из SMS');
});

test('TSON demo panel opens from its button and on any keyboard layout', async ({ page }) => {
  await page.goto('/tson/?dev=1&lang=ru&theme=light');
  const demo = page.locator('.demo');
  await page.getByRole('button', { name: 'Демо-панель' }).click();
  await expect(demo).toBeVisible();
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await expect(demo).toBeHidden();
  // The same key types «ё» or «]» on a Russian layout; only its code is stable.
  await page.locator('#l-user').focus();
  await page.evaluate(() => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: ']', code: 'Backquote', bubbles: true })));
  await expect(demo).toBeVisible();
});

test('TSON state on view stands still until it is touched', async ({ page }) => {
  await open(page, 'time-warning');
  await settled(page);
  const timer = page.locator('.sessionbar__timer');
  const stopped = await timer.textContent();
  await page.waitForTimeout(1500);
  await expect(timer).toHaveText(stopped);
  await page.locator('.s-form__form h2').first().click();
  await expect(timer).not.toHaveText(stopped);
  await expect(page).not.toHaveURL(/state=/);
});
