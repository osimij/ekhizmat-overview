import { test, expect } from '@playwright/test';

test.use({ reducedMotion: 'no-preference' });

test('Admin theme choices use the canonical system, light, and dark icons', async ({ page }) => {
  await page.goto('/admin/services.html?lang=ru&theme=light');
  await page.locator('[data-admin-profile-trigger]').first().click();

  const choices = page.locator('#admProfilePop [data-admin-theme-choice]');
  await expect(choices).toHaveCount(3);
  await expect(page.locator('#admProfilePop [data-admin-theme-choice="system"] use')).toHaveAttribute(
    'href',
    '/design-system/assets/icons.svg#i-theme-system',
  );
  await expect(page.locator('#admProfilePop [data-admin-theme-choice="light"] use')).toHaveAttribute(
    'href',
    '/design-system/assets/icons.svg#i-sun',
  );
  await expect(page.locator('#admProfilePop [data-admin-theme-choice="dark"] use')).toHaveAttribute(
    'href',
    '/design-system/assets/icons.svg#i-moon',
  );
});

test('Admin icon rail stays collapsed between registries and expands with its active row', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/admin/services.html?lang=ru&theme=light');
  const rail = page.locator('aside').first();
  const toggle = page.locator('[data-ekh-side-toggle]');
  await expect(rail).toHaveCSS('width', '248px');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(rail).toHaveCSS('width', '64px');
  const forms = rail.getByRole('link', { name: 'Формы', exact: true });
  const icon = await forms.locator('svg').boundingBox();
  expect(icon.x + icon.width / 2).toBeCloseTo(32, 0);
  await forms.click();
  await expect(page).toHaveURL(/admin\/forms$/);
  await expect(rail).toHaveCSS('width', '64px');
  await expect(forms).toHaveAttribute('aria-current', 'page');
  await toggle.click();
  await expect(rail).toHaveCSS('width', '248px');
  await expect(forms).toHaveText('Формы');
});
