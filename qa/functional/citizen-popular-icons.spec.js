import { test, expect } from '@playwright/test';

test('popular service icons stay upright and play one gesture per hover', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/citizen/?lang=ru');
  const cards = page.locator('#popGrid a.pop-card');
  for (const audience of ['person', 'biz']) {
    if (audience === 'biz') {
      await page.locator('.dd.acct .dd-btn').click();
      await page.locator('[data-acct="biz"]').click();
    }
    await expect(cards).toHaveCount(6);
    const icons = cards.locator('.tile svg');
    await expect.poll(() => icons.evaluateAll(nodes => nodes.every(svg =>
      getComputedStyle(svg).transform === 'none' &&
      [...svg.querySelectorAll('use')].every(part => part.getBBox().width > 0)
    ))).toBe(true);

    for (const card of await cards.all()) {
      await card.hover();
      const icon = card.locator('.tile svg');
      const animations = await icon.evaluate(el => el.getAnimations({ subtree: true }).map(a => ({
        internal: a.effect.target !== el,
        iterations: a.effect.getTiming().iterations,
      })));
      expect(animations.length).toBeGreaterThan(1);
      expect(animations.every(a => a.internal && a.iterations === 1)).toBe(true);
      await expect(icon).toHaveCSS('transform', 'none');
    }
    await expect(page.locator('#popGrid .is-playing')).toHaveCount(0);
    await expect(cards.last()).toHaveAttribute('href', /^#\/service\//);
  }
});

test('reduced motion keeps service links usable with static icons', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/citizen/?lang=tg');
  const card = page.locator('#popGrid a').first();
  await card.hover();
  await expect(card.locator('.tile svg')).toHaveCSS('transform', 'none');
  expect(await card.locator('.tile').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  const href = await card.getAttribute('href');
  await card.click();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe(href);
});

test('the open passport holds its portrait flush with the text', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/citizen/?lang=ru');
  const passport = page.locator('#popGrid .i-cat-passport');
  await passport.hover();
  const details = await passport.evaluate(svg => {
    const animations = svg.getAnimations({ subtree: true });
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = animation.effect.getTiming().duration / 2;
    }
    const id = svg.querySelector('.pop-id');
    const [portrait, text] = [...id.children].map(node => node.getBoundingClientRect());
    return {
      duration: animations[0].effect.getTiming().duration,
      visible: getComputedStyle(id).opacity,
      gap: Math.abs(portrait.left - text.left),
      coverEdge: svg.querySelector('.pop-part-cover').getBoundingClientRect().right,
      portraitEdge: portrait.left,
    };
  });
  expect(details.duration).toBe(900);
  expect(details.visible).toBe('1');
  expect(details.gap).toBeLessThan(0.1);
  expect(details.portraitEdge).toBeGreaterThan(details.coverEdge);
});

test('the scales swing past level and settle with both pans upright', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/citizen/?lang=ru');
  await page.locator('.dd.acct .dd-btn').click();
  await page.locator('[data-acct="biz"]').click();
  const scales = page.locator('.pop-card .i-cat-justice');
  await scales.hover();
  const samples = await scales.evaluate(svg => {
    const animations = svg.getAnimations({ subtree: true });
    animations.forEach(a => a.pause());
    const beam = svg.querySelector('.pop-balance');
    const pans = [...beam.querySelectorAll('.pop-tray-left, .pop-tray-right')];
    const duration = Math.max(...animations.map(a => a.effect.getComputedTiming().endTime));
    // Sample the initial tip, each reversal and the final resting pose.
    return [.26, .445, .63, .815, 1].map(t => {
      for (const a of animations) a.currentTime = duration * t;
      const angle = node => Math.atan2(node.getCTM().b, node.getCTM().a);
      return { tilt: angle(beam), level: pans.every(p => Math.abs(angle(p)) < .001) };
    });
  });
  expect(samples.every(s => s.level)).toBe(true);
  const angles = samples.map(s => s.tilt);
  for (let i = 1; i < angles.length - 1; i++) {
    expect(angles[i] * angles[i - 1]).toBeLessThan(0);
    expect(Math.abs(angles[i])).toBeLessThan(Math.abs(angles[i - 1]));
  }
  expect(angles.at(-1)).toBeCloseTo(0, 3);
});

test('the design system previews the same icons and responsive sizes as Popular Services', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/design-system/styleguide.html?lang=ru#service-icons');
  const samples = page.locator('#sgServiceIcons .pop-icon');
  await expect(samples).toHaveCount(9);
  await expect(samples.first()).toHaveCSS('width', '40px');
  const preview = page.getByRole('button', { name: 'Паспорт', exact: true });
  await preview.press('Enter');
  await expect(preview.locator('.pop-icon')).toHaveClass(/is-playing/);
  const names = icons => icons.map(svg => svg.classList[1]);
  const available = await samples.evaluateAll(names);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(samples.first()).toHaveCSS('width', '36px');
  await page.goto('/citizen/?lang=ru');
  const icons = page.locator('#popGrid .pop-icon');
  await expect(icons.first()).toHaveCSS('width', '36px');
  const citizen = await icons.evaluateAll(names);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(icons.first()).toHaveCSS('width', '40px');
  await page.locator('.dd.acct .dd-btn').click();
  await page.locator('[data-acct="biz"]').click();
  expect(new Set([...citizen, ...await icons.evaluateAll(names)])).toEqual(new Set(available));
});
