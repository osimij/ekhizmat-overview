import { test, expect } from '@playwright/test';

/* The shared toast (design-system/js/toast.js): ЦОН, the admin overview and the
   style guide all speak through it. */
test('Toasts stack, wait under the pointer and leave three ways', async ({ page }) => {
  await page.goto('/design-system/styleguide.html');
  const toasts = page.locator('.ekh-toast');
  const done = page.locator('#toastDemo');

  // The same answer twice is one card that lives longer.
  await done.click();
  await done.click();
  await expect(toasts).toHaveCount(1);
  await page.locator('#toastErrorDemo').click();
  await page.mouse.move(10, 10);
  await expect(toasts).toHaveCount(2);
  await expect(toasts.last()).toHaveAttribute('role', 'alert');
  await expect(toasts.last().locator('.ekh-toast__text')).toBeVisible();

  // At rest the older card only peeks out; under the pointer the pile is a list.
  const step = () => toasts.evaluateAll(([older, newer]) => newer.getBoundingClientRect().top - older.getBoundingClientRect().top);
  await expect.poll(step).toBeCloseTo(9, 0);
  await toasts.last().hover();
  await expect.poll(step).toBeGreaterThan(40);
  await page.waitForTimeout(4500);
  await expect(toasts).toHaveCount(2);

  // Swiped aside, then closed with the button.
  const box = await toasts.last().boundingBox();
  await page.mouse.move(box.x + 60, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 20, { steps: 4 });
  await page.mouse.up();
  await expect(toasts).toHaveCount(1);
  await toasts.locator('.ekh-toast__close').click();
  await expect(toasts).toHaveCount(0);

  // Left alone, it goes by itself.
  await page.mouse.move(10, 10);
  await done.press('Enter');
  await expect(toasts).toHaveCount(1);
  await expect(toasts).toHaveCount(0, { timeout: 6000 });
});
