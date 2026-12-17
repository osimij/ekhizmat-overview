import { test, expect } from '@playwright/test';

async function openHome(page) {
  await page.goto('/citizen/?lang=ru&theme=light');
}

test('the band sits between the life situations and the news, and is gone once signed in', async ({ page }) => {
  await openHome(page);
  const order = await page.evaluate(() => {
    const [life, start, news] = ['#momH', '#startSect', '#newsSect'].map(s => document.querySelector(s));
    return Boolean(life.compareDocumentPosition(start) & Node.DOCUMENT_POSITION_FOLLOWING)
      && Boolean(start.compareDocumentPosition(news) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(order).toBe(true);
  await expect(page.locator('#startSect')).toBeVisible();

  await page.evaluate(() => localStorage.setItem('ekh.citizen.auth', '1'));
  await page.reload();
  await expect(page.locator('#startSect')).toBeHidden();
});

for (const [width, lang, theme] of [[1440, 'ru', 'light'], [960, 'tg', 'dark'], [620, 'en', 'light'], [360, 'tg', 'dark']]) {
  test(`all steps stay visible with two dotted connectors at ${width}px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 680 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(`/citizen/?lang=${lang}&theme=${theme}`);
    const band = page.locator('#start');
    await band.scrollIntoViewIfNeeded();
    await expect(band.getByRole('tab')).toHaveCount(0);
    await expect(band.getByRole('listitem')).toHaveCount(3);
    await expect(band.locator('h3:visible')).toHaveCount(3);
    const descriptions = band.locator('.start-steps p:visible');
    await expect(descriptions).toHaveCount(3);
    const compact = await descriptions.evaluateAll(nodes => nodes.every(node => {
      const fontSize = parseFloat(getComputedStyle(node).fontSize);
      return node.getBoundingClientRect().width <= 18 * fontSize && node.scrollWidth <= node.clientWidth;
    }));
    expect(compact).toBe(true);
    await expect(band.getByRole('link')).toHaveCount(2);
    const numbers = band.locator('.start-n');
    await expect(numbers).toHaveText(['01', '02', '03']);
    await expect(numbers.first()).toHaveCSS('border-right-width', '1px');
    await expect(numbers.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const stops = await band.locator('.start-meta').evaluateAll(nodes => nodes.map(node => {
      const line = getComputedStyle(node, '::after');
      const { x, y } = node.getBoundingClientRect();
      return { x, y, dots: line.backgroundImage.includes('radial-gradient'), repeat: line.backgroundRepeat };
    }));
    expect(stops.map(s => s.dots)).toEqual([true, true, false]);
    for (const stop of stops.slice(0, 2)) {
      expect(stop.repeat).toBe(width > 850 ? 'space no-repeat' : 'no-repeat space');
    }
    const axis = width > 850 ? 'x' : 'y';
    expect(stops[0][axis]).toBeLessThan(stops[1][axis]);
    expect(stops[1][axis]).toBeLessThan(stops[2][axis]);
    expect(await band.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
}

test('sign-in opens the real dialog and identity help leads to the guide', async ({ page }) => {
  await openHome(page);
  await page.locator('#startLogin').click();
  await expect(page.locator('#loginPhone')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#loginPhone')).toBeHidden();
  await page.locator('#start').getByRole('link').last().click();
  await expect(page).toHaveURL(/#\/help\/sign-in$/);
});

for (const width of [1440, 390]) {
  test(`phone, dots, passport, dots and folder play in order at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width, height: 880 });
    await openHome(page);
    const steps = page.locator('.start-steps');
    await expect(steps).toHaveClass(/is-waiting/);
    await steps.scrollIntoViewIfNeeded();
    await expect(steps).toHaveClass(/is-tracing/);
    const frames = await steps.evaluate(root => {
      const animations = root.getAnimations({ subtree: true });
      const stableColor = getComputedStyle(root.querySelector('.start-meta'), '::after').color;
      const sequence = animations.filter(a => ['start-sms', 'start-trace', 'pop-open', 'start-file'].includes(a.animationName));
      animations.forEach(a => a.pause());
      return sequence.map(a => {
        const { delay, duration } = a.effect.getTiming();
        animations.forEach(item => item.currentTime = delay + duration / 2);
        const clips = [...root.querySelectorAll('.start-meta')].slice(0, 2)
          .map(el => getComputedStyle(el, '::after').clipPath);
        const neutral = [...root.querySelectorAll('.start-meta')].slice(0, 2)
          .every(el => getComputedStyle(el, '::after').color === stableColor);
        const spring = [a.effect.getTiming(), ...a.effect.getKeyframes()]
          .some(frame => frame.easing.startsWith('linear('));
        return { name: a.animationName, delay, end: delay + duration, clips, neutral, spring };
      });
    });
    expect(frames.map(f => f.name)).toEqual(['start-sms', 'start-trace', 'pop-open', 'start-trace', 'start-file']);
    expect(frames.every(f => f.neutral)).toBe(true);
    expect(frames.map(f => f.spring)).toEqual([true, false, true, false, true]);
    frames.slice(1).forEach((frame, i) => expect(frame.delay).toBeCloseTo(frames[i].end));
    const half = width > 850 ? 'inset(0px 50% 0px 0px)' : 'inset(0px 0px 50%)';
    expect(frames[1].clips[0]).toBe(half);
    expect(frames[3].clips).toEqual(['none', half]);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(steps).toHaveClass(/is-waiting/);
    await steps.scrollIntoViewIfNeeded();
    await expect(steps).toHaveClass(/is-tracing/);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(steps).not.toHaveClass(/is-tracing|is-waiting/);
    // The shared 0.01ms reduced-motion transitions can remain registered until the next paint.
    const pending = () => steps.evaluate(el => el.getAnimations({ subtree: true }).map(a => a.effect.getTiming().duration));
    expect((await pending()).every(duration => duration <= 0.01)).toBe(true);
    await expect.poll(pending, { timeout: 500 }).toEqual([]);
  });
}
