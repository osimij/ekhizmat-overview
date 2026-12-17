import { test, expect } from '@playwright/test';

test('life situations are a scrolling row of illustrated cards that open their page, «see all» on the heading line', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/citizen/?present=1&theme=light&lang=ru');

  await expect(page.locator('.emerg')).toHaveCount(0);
  await expect(page.locator('#searchInput')).toHaveAttribute('placeholder', 'Я хочу получить загранпаспорт');
  await expect(page.locator('#momH')).toHaveCSS('font-size', '24px');
  await expect(page.locator('#momH')).toHaveCSS('font-weight', '600');
  const cards = page.locator('#moments > .moment');
  await expect(cards).toHaveCount(6);
  // every card is a link to its situation's page — never straight into a service
  const hrefs = await cards.evaluateAll((items) => items.map((card) => card.getAttribute('href')));
  expect(hrefs.every((href) => /^#\/life\/[a-z]+$/.test(href))).toBe(true);
  // The action and the scene share a single card link.
  const scenes = cards.locator('img.moment-art');
  await expect(scenes).toHaveCount(6);
  await expect.poll(() => scenes.evaluateAll(images => new Set(images.filter(i => i.naturalWidth > 0).map(i => i.src)).size)).toBe(6);
  await expect(cards.locator('button, a, .moment-ic, .moment-link')).toHaveCount(0);
  await expect(cards.locator('.moment-cta')).toHaveText([
    'С чего нам начать?', 'Что оформить первым?', 'С чего начать?', 'Как поставить на учёт?',
    'Как оформить пенсию?', 'Какие нужны документы?',
  ]);
  await expect(cards.first().locator('.moment-title')).toHaveText('Планируем свадьбу');
  await expect(cards.first().locator('.moment-text')).toHaveText('ЗАГС, медицинские услуги и полезные справки');
  const layout = await cards.evaluateAll(items => items.map(card => {
    const box = card.getBoundingClientRect();
    const art = card.querySelector('.moment-art').getBoundingClientRect();
    const title = card.querySelector('.moment-title').getBoundingClientRect();
    const cta = card.querySelector('.moment-cta').getBoundingClientRect();
    return {
      top: box.top, left: box.left, right: box.right, width: box.width, height: box.height,
      inset: title.left - box.left, gap: title.top - art.bottom,
      action: [cta.left - box.left, box.bottom - cta.bottom],
    };
  }));
  expect(new Set(layout.map(c => c.top)).size).toBe(1);
  expect(new Set(layout.map(c => c.width)).size).toBe(1);
  expect(new Set(layout.map(c => c.height)).size).toBe(1);
  expect(layout[3].right - layout[0].left).toBeCloseTo(1250, 0);
  for (const card of layout) {
    expect(card.inset).toBe(20);
    expect(card.gap).toBe(20);
    expect(card.action).toEqual([20, 20]);
  }
  const nav = page.locator('.moments-nav button');
  await expect(nav.first()).toBeDisabled();
  await nav.last().click();
  await expect.poll(() => cards.nth(1).evaluate(c => Math.round(c.getBoundingClientRect().left))).toBe(Math.round(layout[0].left));
  await nav.last().click();
  await expect(nav.last()).toBeDisabled();
  await nav.first().click();
  await expect(nav.last()).toBeEnabled();
  await expect(cards.locator('.moment-cta svg[aria-hidden="true"] use[href$="#i-chev-r"]')).toHaveCount(6);
  await expect(page.locator('#moments .moment-go')).toHaveCount(0);

  // Popular services contributes 16px to the shared 64px gap above the title.
  const band = await page.locator('#moments').evaluate((row) => {
    const section = row.closest('section');
    const box = section.getBoundingClientRect();
    const popular = document.querySelector('#popGrid').getBoundingClientRect();
    const title = document.querySelector('#momH').getBoundingClientRect();
    return {
      background: getComputedStyle(section).backgroundColor,
      gap: Math.round(title.top - popular.bottom), bottom: Math.round(box.bottom - row.firstElementChild.getBoundingClientRect().bottom),
      // the paper reaches the viewport edges through the band's spread shadow
      shadow: getComputedStyle(section).boxShadow.includes('rgb(255, 255, 255)'),
    };
  });
  expect(band).toEqual({ background: 'rgb(255, 255, 255)', gap: 64, bottom: 80, shadow: true });

  // «see all» shares the heading's line, centred on it, before the navigation controls — and is the full list
  const more = page.locator('section[aria-labelledby="momH"] .sect-more');
  await expect(more).toHaveText('Смотреть все');
  await expect(more).toHaveAttribute('href', '#/life');
  await expect(more).toHaveCSS('font-weight', '400');
  const heading = await page.evaluate(() => {
    const title = document.querySelector('#momH').getBoundingClientRect();
    const link = document.querySelector('section[aria-labelledby="momH"] .sect-more').getBoundingClientRect();
    return { titleCenter: title.top + title.height / 2, linkCenter: link.top + link.height / 2, linkRight: Math.round(link.right) };
  });
  expect(Math.abs(heading.titleCenter - heading.linkCenter)).toBeLessThanOrEqual(1);
  expect(heading.linkRight).toBeLessThan(layout[3].right);
  expect(await nav.last().evaluate(el => el.getBoundingClientRect().right)).toBeCloseTo(layout[3].right, 0);
  // Match by destination because the full list orders these topics differently.
  const colours = (items) => Object.fromEntries(items.map((card) => [card.hash, getComputedStyle(card).backgroundColor]));
  const homeColours = await cards.evaluateAll(colours);
  expect(new Set(Object.values(homeColours)).size).toBe(6);
  await more.click();
  await expect(page).toHaveURL(/#\/life$/);
  await expect(page.locator('#lifeTitle')).toHaveText('Жизненные ситуации');
  await expect(page.locator('#lifeAll > .moment')).toHaveCount(12);
  expect(await page.locator('#lifeAll > .moment').evaluateAll(colours)).toMatchObject(homeColours);
  const listArt = page.locator('#lifeAll .moment img');
  expect(await listArt.evaluateAll(items => items.map(i => i.src).sort())).toEqual(await scenes.evaluateAll(items => items.map(i => i.src).sort()));
});

test('life situations scroll edge to edge without overflowing the page', async ({ page }) => {
  await page.goto('/citizen/?present=1&theme=light&lang=ru');
  for (const [width, count] of [[1000, 3], [620, 2], [520, 1], [390, 1], [320, 1]]) {
    await page.setViewportSize({ width, height: 800 });
    const row = page.locator('#moments');
    await expect.poll(() => row.evaluate(el => el.clientWidth)).toBe(width);
    await expect.poll(() => row.evaluate(el => {
      const gap = parseFloat(getComputedStyle(el).columnGap);
      const available = el.clientWidth - 2 * parseFloat(getComputedStyle(el).paddingLeft);
      return (available + gap) / (el.firstElementChild.getBoundingClientRect().width + gap);
    })).toBeCloseTo(count, 1);
    const overflow = await page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    const clipped = await page.locator('#moments .moment-copy > *').evaluateAll((lines) =>
      lines.filter((line) => line.scrollHeight > line.clientHeight + 1 || line.scrollWidth > line.clientWidth + 1)
        .map((line) => line.textContent));
    expect(clipped).toEqual([]);
    const clear = await page.locator('#moments .moment').evaluateAll(cards => cards.every(card => {
      const action = card.querySelector('.moment-cta').getBoundingClientRect();
      const scene = card.querySelector('.moment-art').getBoundingClientRect();
      return action.top >= scene.bottom && action.right <= card.getBoundingClientRect().right;
    }));
    expect(clear).toBe(true);
  }
});

test('a situation page lists its steps in order, each service opening its overview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?theme=light&lang=ru');
  await page.locator('#moments .moment', { hasText: 'Планируем свадьбу' }).locator('.moment-cta').click();
  await expect(page).toHaveURL(/#\/life\/wedding$/);

  // where am I: ancestors only, the h1 on the same content edge
  await expect(page.locator('#lifeTitle')).toHaveText('Планируем свадьбу');
  await expect(page.locator('#lifeTitle')).toHaveCSS('font-size', '28px');
  await expect(page.locator('#scr-life .ekh-crumbs a')).toHaveText(['Главная', 'Жизненные ситуации']);
  const edges = await page.evaluate(() => {
    const crumb = document.createRange();
    crumb.selectNodeContents(document.querySelector('#scr-life .ekh-crumbs a'));
    return { crumb: Math.round(crumb.getBoundingClientRect().left), title: Math.round(document.querySelector('#lifeTitle').getBoundingClientRect().left) };
  });
  expect(edges.crumb).toBe(edges.title);
  // the page opens on the card's scene
  await expect(page.locator('.life-hero__art')).toHaveAttribute('src', await page.locator('#moments .moment-art').first().getAttribute('src'));

  // numbered steps, a step without an online service says what happens in person
  const steps = page.locator('.life-step');
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(0).locator('h2')).toContainText('Подаёте заявление в ЗАГС');
  await expect(steps.nth(2).locator('.life-svc')).toHaveCount(0);
  await expect(steps.nth(0).locator('.life-need li')).toHaveCount(3);
  // every service names its time and agency and carries the catalogue's fee tag
  const row = steps.nth(0).locator('.life-svc').first();
  await expect(row).toHaveAttribute('href', /^#\/service\/family\/[a-z0-9]+$/);
  await expect(row.locator('b')).toHaveText('Регистрация брака');
  await expect(row.locator('.life-svc__copy span')).toContainText('рабочих дней');
  await expect(row.locator('.tag')).toHaveText('платно');

  // the contents menu: every step plus «useful to know», the first one current
  const toc = page.locator('.life-toc .pn');
  await expect(toc).toHaveCount(5);
  await expect(toc.first()).toHaveAttribute('aria-current', 'true');
  await toc.nth(2).click();
  await expect(page).toHaveURL(/#\/life\/wedding\/s3$/);
  await expect(toc.nth(2)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#life-s3-h')).toBeFocused();
  await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('#life-s3').getBoundingClientRect().top))).toBeLessThan(120);

  // a service opens the same overview the catalogue does; Back returns to the situation
  await row.click();
  await expect(page).toHaveURL(/#\/service\/family\//);
  await expect(page.locator('#svcTitle')).toContainText('регистрация брака');
  await page.goBack();
  await expect(page.locator('#lifeTitle')).toHaveText('Планируем свадьбу');

  // other situations close the page with the same cards
  await expect(page.locator('.life-more .moment')).toHaveCount(3);
});

test('situation pages deep-link to a step, offer their built flow, and fall back to the list', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?theme=light&lang=ru#/life/move/s4');
  await expect(page.locator('#lifeTitle')).toHaveText('Переезжаю в другой город');
  await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('#life-s4').getBoundingClientRect().top))).toBeLessThan(120);
  await expect(page.locator('.life-toc .pn[data-life-link="s4"]')).toHaveAttribute('aria-current', 'true');

  // a situation with a built flow leads with it: the baby journey is one primary action
  await page.goto('/citizen/?theme=light&lang=ru#/life/baby');
  await expect(page.locator('.life-hero__act .btn-pri')).toHaveAttribute('href', '#/journey');
  await expect(page.locator('#scr-life .btn-pri')).toHaveCount(1);

  // an unknown situation lands on the full list
  await page.goto('/citizen/?theme=light&lang=ru#/life/nope');
  await expect(page).toHaveURL(/#\/life$/);
  await expect(page.locator('#lifeAll > .moment')).toHaveCount(12);
});

test('the search offers a situation in everyday words and opens its page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?theme=light&lang=ru');
  await page.locator('#searchInput').fill('свадьба');
  const first = page.locator('#searchItems .s-item').first();
  await expect(first.locator('.s-item__label')).toHaveText('Планируем свадьбу');
  await expect(first.locator('.meta')).toHaveText('Жизненная ситуация');
  await first.click();
  await expect(page).toHaveURL(/#\/life\/wedding$/);
});

test('the illustration sprite parses and the home actions adapt to dark mode', async ({ page }) => {
  await page.goto('/citizen/?theme=light&lang=ru');
  const sprite = await page.evaluate(async () => {
    const text = await (await fetch('/design-system/assets/illustrations.svg')).text();
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    return { broken: doc.querySelector('parsererror') !== null, symbols: doc.querySelectorAll('symbol[id^="ill-"]').length };
  });
  expect(sprite).toEqual({ broken: false, symbols: 46 });
  const ink = () => page.locator('#moments .moment-cta').evaluateAll(drawings =>
    drawings.map(art => getComputedStyle(art).color));
  const light = await ink();
  expect(new Set(light).size).toBe(6);
  await page.goto('/citizen/?theme=dark&lang=ru');
  const dark = await ink();
  expect(new Set(dark).size).toBe(6);
  expect(dark.every((colour, i) => colour !== light[i])).toBe(true);
});

test('a situation page holds at phone width: no overflow, steps use the full width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/citizen/?theme=light&lang=tg#/life/biz');
  await expect(page.locator('#lifeTitle')).toHaveText('Тиҷорат мекушоям');
  const metrics = await page.evaluate(() => {
    const number = document.querySelector('.life-step__n').getBoundingClientRect();
    const text = document.querySelector('.life-step__text').getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      // on a phone the body drops the desktop indent and starts on the number's edge
      indent: Math.round(text.left - number.left),
    };
  });
  expect(metrics.overflow).toBeLessThanOrEqual(1);
  expect(metrics.indent).toBe(0);

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/citizen/?theme=light&lang=ru#/life/baby');
  const related = page.locator('.life-more__grid');
  await expect(related.locator('.moment').first()).toBeVisible();
  expect(await related.evaluate(row => row.scrollWidth > row.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
});

test('rapid arrow clicks accumulate and a horizontal gesture takes over the life row', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({width: 960, height: 800});
  await page.goto('/citizen/?lang=ru');
  const row = page.locator('#moments');
  await row.evaluate(el => el.scrollIntoView({block:'center'}));
  const next = page.locator('.moments-nav button').last();
  const step = await row.evaluate(el => el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left);
  const position = () => row.evaluate(el => el.scrollLeft);
  await next.dblclick();
  await expect.poll(position).toBeCloseTo(Math.round(2 * step), 0);
  // Interrupt inside the first moving frame. A separate hover action
  // can take longer than the entire glide on a busy test worker.
  await row.evaluate((el, step) => {
    el.addEventListener('scroll', () => {
      el.dispatchEvent(new WheelEvent('wheel', {deltaX: -step, bubbles: true}));
      el.scrollLeft -= step;
    }, {once: true});
    document.querySelector('.moments-nav button:last-child').click();
  }, step);
  await expect.poll(position).toBeCloseTo(Math.round(step), 0);
});
