import { test, expect } from '@playwright/test';

test('mobile concept exposes the adapted top-level navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mobile/?mode=app&theme=light&lang=ru');

  const navigation = page.locator('.bottom-nav');
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole('button')).toHaveCount(5);
  await expect(navigation.getByRole('button', { name: 'Главная' })).toHaveAttribute('aria-current', 'page');

  await navigation.getByRole('button', { name: 'Документы' }).click();
  await expect(page.locator('#screen-wallet')).toBeVisible();
  await page.locator('[data-document="travel"]').click();
  await expect(page.locator('[data-reveal]')).toHaveAccessibleName('Скрыть данные');
  await expect(page.locator('.pass-data')).toContainText('P 0074612');
  await page.locator('[data-present]').click();
  await expect(page.locator('#qrTitle')).toHaveText('Загранпаспорт');
  await expect(page.locator('#qrModal')).toBeVisible();
  await page.getByRole('button', { name: 'Готово' }).click();
  await expect(page.locator('#qrModal')).toBeHidden();
  await expect(page.locator('.pass-data')).toHaveCount(0);
});

test('passport service completes the focused three-step mobile flow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mobile/?mode=app&theme=light&lang=ru');

  await page.locator('.bottom-nav').getByRole('button', { name: 'Услуги' }).click();
  await page.locator('#serviceSearch').fill('паспорт');
  await expect(page.locator('.service-row')).toHaveCount(1);
  await page.locator('.service-row').click();
  await expect(page.locator('#serviceSheet')).toBeVisible();
  await page.locator('#startService').click();

  await expect(page.locator('#flowStep1')).toBeVisible();
  await page.locator('#flowStep1').getByRole('button', { name: 'Продолжить' }).click();
  await page.getByText('Доставка домой', { exact: true }).click();
  await page.locator('#flowStep2').getByRole('button', { name: 'Продолжить' }).click();
  await page.locator('#flowConsent').check();
  await page.locator('#submitApplication').click();

  await expect(page.locator('#flowSuccess')).toBeVisible();
  await expect(page.getByText('№ТҶ-2026-184551', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'К заявлениям' }).click();
  await expect(page.locator('#screen-applications')).toBeVisible();
  await expect(page.locator('#newApplicationCard')).toBeVisible();
});

test('wallet keeps the five documents distinct and hides expired presentation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00Z'));
  await page.setViewportSize({width: 320, height: 640});
  await page.goto('/mobile/?mode=app&screen=wallet&theme=dark&lang=tg');
  for (const [kind, number] of Object.entries({
    tax: '6404 1893 0021', military: 'ВБ 083124', drive: 'AB 552901', travel: 'P 0074612', id: 'A 04290133',
  })) {
    const target = page.locator('.document-stack [data-document="' + kind + '"]');
    await target.click();
    await expect(page.locator('[data-present]')).toBeVisible({ visible: kind !== 'id' });
    await expect(page.locator('.pass-data')).toContainText(number);
    expect(await page.locator('.pass-rotor').evaluate(el => el.getAnimations().length)).toBe(0);
    if (kind === 'id') await expect(page.locator('.pass-data')).toContainText('Муҳлат гузашт');
    await page.keyboard.press('Escape');
    await expect(target).toBeFocused();
    await expect(page.locator('.pass-data')).toHaveCount(0);
  }
});

test('each document has unique artwork and the preview finish follows it through the wallet', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mobile/?mode=app&screen=wallet&lang=ru&finish=engraved');
  await expect(page.locator('.document-stack [data-document="id"]')).toHaveAccessibleName('Паспорт');
  await expect(page.locator('.document-stack [data-document="travel"]')).toHaveAccessibleName('Загранпаспорт');
  const covers = page.locator('.document-stack .pass-lines path');
  await expect(covers).toHaveCount(5);
  expect(await covers.evaluateAll(paths => new Set(paths.map(path => path.getAttribute('d'))).size)).toBe(5);
  const crown = page.locator('.pass-face .pass-crown');
  await page.locator('.document-stack [data-document="travel"]').click();
  await page.locator('[data-reveal]').click();
  await expect(page.locator('.pass-data')).toHaveCount(0);
  for (const finish of ['engraved', 'raised', 'recessed', 'seal']) {
    const control = page.locator(`[data-coating="${finish}"]`);
    await control.click();
    await expect(control).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#screen-wallet')).toHaveAttribute('data-finish', finish);
    await expect(crown).toBeVisible();
    const plate = await crown.evaluate(async element => {
      const img = new Image();
      img.src = getComputedStyle(element).backgroundImage.slice(5, -2);
      await img.decode();
      const rect = element.getBoundingClientRect();
      const card = element.closest('.document-card').getBoundingClientRect();
      return [img.naturalWidth, rect.left + rect.width / 2 - card.left - card.width / 2,
        rect.top + rect.height / 2 - card.top - card.height / 2];
    });
    expect(plate[0]).toBeGreaterThanOrEqual(500);
    expect(Math.abs(plate[1])).toBeLessThan(1);
    expect(Math.abs(plate[2])).toBeLessThan(1);
  }
  await page.locator('[data-reveal]').click();
  await expect(page.locator('.finish-picker')).toBeHidden();
  await page.locator('[data-return]').click();
  await expect(page.locator('[data-coating="seal"]')).toHaveAttribute('aria-pressed','true');
  await page.reload();
  await expect(page.locator('[data-coating="seal"]')).toHaveAttribute('aria-pressed','true');
  await page.goto('/mobile/?mode=app&screen=wallet');
  await expect(page.locator('.finish-picker')).toHaveCount(0);
  await expect(page.locator('#screen-wallet')).toHaveAttribute('data-finish', 'emboss');
  await expect(page.locator('.document-stack .pass-lines')).toHaveCount(0);
});

test('emboss and deboss change the light on the same corner emblem', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mobile/?mode=app&screen=wallet&lang=ru&finish=emboss');
  await page.locator('.document-stack [data-document="id"]').click();
  const face = page.locator('.pass-face');
  const crown = face.locator('.pass-crown');
  await face.click();
  await expect(face.locator('.pass-data')).toHaveCount(0);
  const plates = new Set();
  for (const finish of ['emboss', 'deboss']) {
    const button = page.locator(`[data-coating="${finish}"]`);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(face.locator('.pass-lines')).toBeHidden();
    await expect(face.locator('.pass-logo')).toBeHidden();
    expect(await face.locator('.pass-country').innerText()).toBe('Ҷумҳурии\nТоҷикистон');
    await expect(crown).toBeVisible();
    const stamp = await crown.evaluate(async el => {
      const card = el.closest('.document-card').getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const images = await Promise.all(['::before', '::after'].map(async side => {
        const image = new Image();
        image.src = getComputedStyle(el, side).backgroundImage.slice(5, -2);
        await image.decode();
        return image.src;
      }));
      return { images, size: rect.width / card.width,
        left: (rect.left - card.left) / card.width, top: (rect.top - card.top) / card.height };
    });
    stamp.images.forEach(image => plates.add(image));
    expect(stamp.size).toBeCloseTo(.135, 2);
    expect(stamp.left).toBeGreaterThan(.8);
    expect(stamp.top).toBeGreaterThan(.7);
  }
  expect(plates.size).toBe(4);
  await page.reload();
  await expect(page.locator('[data-coating="deboss"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-coating="metal"]').click();
  await expect(page.locator('.document-stack [data-document="id"] .pass-lines')).toBeVisible();
});

test('metal wallet keeps the emblem in the corner and the compact flag clear of titles', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/mobile/?mode=app&screen=wallet&lang=tg&finish=metal');
  await expect(page.locator('[data-coating="metal"]')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => document.fonts.ready);
  const picker = page.locator('.finish-picker');
  expect(await picker.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 640 });
    await expect.poll(() => page.locator('.document-stack .pass-target').evaluateAll(cards => cards.every(card => {
      const country = card.querySelector('.pass-country');
      const label = country.getBoundingClientRect();
      const flag = card.querySelector('.pass-flag').getBoundingClientRect();
      const line = parseFloat(getComputedStyle(country).lineHeight);
      return country.innerText === 'Ҷумҳурии\nТоҷикистон' && Math.abs(label.height - 2 * line) < 1 &&
        Math.abs(label.right - flag.right) < 1 && flag.bottom < label.top &&
        label.bottom < card.getBoundingClientRect().bottom;
    }))).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  for (const kind of ['tax','military','drive','travel','id']) {
    await page.locator(`.document-stack [data-document="${kind}"]`).click();
    const face = page.locator('.pass-face');
    await face.click();
    await expect(face.locator('.pass-data')).toHaveCount(0);
    await expect(face.locator('.pass-logo')).toBeHidden();
    await expect(face.locator('.pass-crown')).toBeVisible();
    const positions = await face.evaluate(element => {
      const rect = selector => element.querySelector(selector).getBoundingClientRect();
      const card = rect('.document-card');
      const crown = rect('.pass-crown');
      const flag = rect('.pass-flag');
      return {
        gap: flag.left - rect('.pass-heading').right,
        below: rect('.pass-country').top - flag.bottom,
        aligned: Math.abs(rect('.pass-country').right - flag.right),
        ratio: flag.width / flag.height,
        crownX: (crown.left - card.left) / card.width,
        crownY: (crown.top - card.top) / card.height,
        size: crown.width / card.width,
      };
    });
    expect(positions.gap).toBeGreaterThan(4);
    expect(positions.below).toBeGreaterThan(2);
    expect(positions.aligned).toBeLessThan(1);
    expect(positions.ratio).toBeCloseTo(1.72, 1);
    expect(positions.crownX).toBeGreaterThan(.8);
    expect(positions.crownY).toBeGreaterThan(.7);
    expect(positions.size).toBeCloseTo(.112, 2);
    await page.locator('[data-return]').click();
  }
});

test('a tap turns the card in 3D and a second tap conceals its details', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/mobile/?mode=app&screen=wallet&lang=ru');
  const origin = page.locator('.document-stack [data-document="drive"]');
  // Inspect the actual animation in the click frame, before it can complete.
  const rotation = await page.evaluateHandle(() => {
    const result = {};
    document.addEventListener('click', () => {
      const effect = document.querySelector('.pass-rotor').getAnimations()[0]?.effect;
      result.duration = effect?.getTiming().duration;
      result.frames = effect?.getKeyframes().map(frame => frame.transform);
    }, { once: true });
    return result;
  });
  await origin.click();
  expect(await rotation.jsonValue()).toEqual({ duration: 400, frames: ['rotateY(0deg)', 'rotateY(180deg)'] });
  const face = page.locator('.wallet-detail .pass-face');
  const rotor = face.locator('.pass-rotor');
  await expect(face.locator('.pass-data')).toContainText('AB 552901');
  await face.click();
  await expect(face.locator('.pass-data')).toHaveCount(0);
  await expect(page.locator('[data-reveal]')).toHaveAttribute('aria-expanded', 'false');
  await face.click();
  await expect(face.locator('.pass-data')).toContainText('AB 552901');
  await page.locator('[data-return]').click();
  await expect(origin).toBeFocused();
  await expect(page.locator('.pass-face')).toHaveCount(0);
  await origin.press('Enter');
  await expect(face.locator('.pass-data')).toContainText('AB 552901');
  expect(await rotor.evaluate(node => node.getAnimations().length)).toBe(0);
});
