import { test, expect } from '@playwright/test';

test('life situations are a scrolling row of illustrated cards that open their page, «see all» on the heading line', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/citizen/?present=1&theme=light&lang=ru');

  await expect(page.locator('.emerg')).toHaveCount(0);
  await expect(page.locator('#searchInput')).toHaveAttribute('placeholder', 'Я хочу получить загранпаспорт');
  await expect(page.locator('#momH')).toHaveCSS('font-size', '24px');
  await expect(page.locator('#momH')).toHaveCSS('font-weight', '600');
  const cards = page.locator('#moments > .life-scene');
  await expect(cards).toHaveCount(6);
  // every card is a link to its situation's page — never straight into a service
  const hrefs = await cards.evaluateAll((items) => items.map((card) => card.getAttribute('href')));
  expect(hrefs.every((href) => /^#\/life\/[a-z]+$/.test(href))).toBe(true);
  // The card is one link: a scene for the theme and the citizen's own words above it.
  const scenes = cards.locator('.life-scene__art--day');
  await expect(scenes).toHaveCount(6);
  await expect(cards.locator('.life-scene__art--night').first()).toBeHidden();
  await expect(cards.locator('button, a, .btn')).toHaveCount(0);
  await expect(cards.locator('.life-scene__title')).toHaveText([
    'Планируем свадьбу', 'У меня родился ребёнок', 'Открываю бизнес', 'Покупаю автомобиль',
    'Выхожу на пенсию', 'Покупаю жильё',
  ]);
  await expect(cards.first().locator('.life-scene__text')).toHaveText('ЗАГС, медицинские услуги и полезные справки');
  const layout = await cards.evaluateAll(items => items.map(card => {
    const box = card.getBoundingClientRect();
    const art = card.querySelector('.life-scene__art--day').getBoundingClientRect();
    const title = card.querySelector('.life-scene__title').getBoundingClientRect();
    return {
      top: box.top, left: box.left, right: box.right, width: box.width, height: box.height,
      inset: [title.left - box.left, title.top - box.top],
      art: [art.left - box.left, art.right - box.right, art.bottom - box.bottom],
    };
  }));
  expect(new Set(layout.map(c => c.top)).size).toBe(1);
  expect(new Set(layout.map(c => c.width)).size).toBe(1);
  expect(new Set(layout.map(c => c.height)).size).toBe(1);
  expect(layout[0].height / layout[0].width).toBeCloseTo(4 / 3, 2);
  expect(layout[3].right - layout[0].left).toBeCloseTo(1250, 0);
  for (const card of layout) {
    expect(card.inset).toEqual([24, 24]);
    for (const edge of card.art) expect(Math.abs(edge)).toBeLessThan(1);
  }
  const nav = page.locator('.moments-nav button');
  await expect(nav.first()).toBeDisabled();
  await nav.last().click();
  await expect.poll(() => cards.nth(1).evaluate(c => Math.round(c.getBoundingClientRect().left))).toBe(Math.round(layout[0].left));
  await nav.last().click();
  await expect(nav.last()).toBeDisabled();
  await nav.first().click();
  await expect(nav.last()).toBeEnabled();
  // the last scenes load once the row brings them near
  await expect.poll(() => scenes.evaluateAll(images => new Set(images.filter(i => i.naturalWidth > 0).map(i => i.src)).size)).toBe(6);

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
  const colours = await cards.evaluateAll((items) => items.map((card) => getComputedStyle(card).backgroundColor));
  expect(new Set(colours).size).toBe(6);
  await more.click();
  await expect(page).toHaveURL(/#\/life$/);
  await expect(page.locator('#lifeTitle')).toHaveText('Жизненные ситуации');
  await expect(page.locator('#lifeAll .life-scene')).toHaveCount(64);
});

test('life situations scroll edge to edge without overflowing the page', async ({ page }) => {
  await page.goto('/citizen/?present=1&theme=light&lang=ru');
  for (const [width, count] of [[1000, 3], [620, 2], [520, 1.45], [390, 1.45], [320, 1.45]]) {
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
    const clipped = await page.locator('#moments .life-scene__copy > *').evaluateAll((lines) =>
      lines.filter((line) => line.scrollHeight > line.clientHeight + 1 || line.scrollWidth > line.clientWidth + 1)
        .map((line) => line.textContent));
    expect(clipped).toEqual([]);
    // the words stay on the scene's quiet top: the drawn things start 38% down
    const clear = await page.locator('#moments .life-scene').evaluateAll(cards => cards.every(card => {
      const words = card.querySelector('.life-scene__text').getBoundingClientRect();
      const scene = card.querySelector('.life-scene__art--day').getBoundingClientRect();
      return words.bottom <= scene.top + scene.height * .38 && words.right <= card.getBoundingClientRect().right;
    }));
    expect(clear).toBe(true);
  }
});

test('a situation page lists its steps in order, each service opening its overview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?theme=light&lang=ru');
  await page.locator('#moments .life-scene', { hasText: 'Планируем свадьбу' }).click();
  await expect(page).toHaveURL(/#\/life\/wedding$/);

  // where am I: ancestors only, the h1 on the same content edge
  await expect(page.locator('#lifeTitle')).toHaveText('Вступление в брак');
  await expect(page.locator('#lifeTitle')).toHaveCSS('font-size', '28px');
  await expect(page.locator('#scr-life .ekh-crumbs a')).toHaveText(['Главная', 'Жизненные ситуации']);
  const edges = await page.evaluate(() => {
    const crumb = document.createRange();
    crumb.selectNodeContents(document.querySelector('#scr-life .ekh-crumbs a'));
    return { crumb: Math.round(crumb.getBoundingClientRect().left), title: Math.round(document.querySelector('#lifeTitle').getBoundingClientRect().left) };
  });
  expect(edges.crumb).toBe(edges.title);
  // the head stands on the card's colour and carries the situation's own picture
  await expect(page.locator('.life-hero__art--day')).toHaveAttribute('src', /wedding-page[^/]*\.svg/);
  await expect(page.locator('.life-hero__art--night')).toBeHidden();
  await expect(page.locator('.life-band')).toHaveCSS('background-color', 'rgb(252, 231, 235)');

  // numbered steps, a step without an online service says what happens in person
  const steps = page.locator('.life-step:not(.life-rest)');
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

  // the workbook's other services for the situation, under its own steps
  await expect(page.locator('#life-rest h2')).toHaveText('Ещё услуги по теме');
  await expect(page.locator('#life-rest h3')).toHaveText(['Собрать справки', 'Провести свадьбу', 'Сменить фамилию и документы']);

  // the contents menu: every step, the other services and «useful to know», the first one current
  const toc = page.locator('.life-toc .pn');
  await expect(toc).toHaveCount(6);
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
  await expect(page.locator('#lifeTitle')).toHaveText('Вступление в брак');

  // other situations close the page with the same cards
  await expect(page.locator('.life-more .life-scene')).toHaveCount(3);
});

test('situation pages deep-link to a step, offer their built flow, and fall back to the list', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?theme=light&lang=ru#/life/move/s4');
  await expect(page.locator('#lifeTitle')).toHaveText('Переезд в новое жильё');
  await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('#life-s4').getBoundingClientRect().top))).toBeLessThan(120);
  await expect(page.locator('.life-toc .pn[data-life-link="s4"]')).toHaveAttribute('aria-current', 'true');

  // a situation with a built flow leads with it: the baby journey is one primary action
  await page.goto('/citizen/?theme=light&lang=ru#/life/baby');
  await expect(page.locator('.life-hero__act .btn-pri')).toHaveAttribute('href', '#/journey');
  await expect(page.locator('#scr-life .btn-pri')).toHaveCount(1);

  // an unknown situation lands on the full list
  await page.goto('/citizen/?theme=light&lang=ru#/life/nope');
  await expect(page).toHaveURL(/#\/life$/);
  await expect(page.locator('#lifeAll .life-scene')).toHaveCount(64);
});

test('the search offers a situation in everyday words and opens its page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?theme=light&lang=ru');
  await page.locator('#searchInput').fill('свадьба');
  const first = page.locator('#searchItems .s-item').first();
  await expect(first.locator('.s-item__label')).toHaveText('Вступление в брак');
  await expect(first.locator('.meta')).toHaveText('Жизненная ситуация');
  await first.click();
  await expect(page).toHaveURL(/#\/life\/wedding$/);
});

test('the illustration sprite parses and the home scenes have a night version', async ({ page }) => {
  await page.goto('/citizen/?theme=light&lang=ru');
  const sprite = await page.evaluate(async () => {
    const text = await (await fetch('/design-system/assets/illustrations.svg')).text();
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    return { broken: doc.querySelector('parsererror') !== null, symbols: doc.querySelectorAll('symbol[id^="ill-"]').length };
  });
  expect(sprite).toEqual({ broken: false, symbols: 46 });
  const cards = () => page.locator('#moments .life-scene').evaluateAll(items => items.map(card => ({
    ground: getComputedStyle(card).backgroundColor,
    shown: [...card.querySelectorAll('.life-scene__art')].filter(art => getComputedStyle(art).display !== 'none').map(art => art.className.split('--')[1]),
  })));
  const light = await cards();
  expect(light.every(({ shown }) => shown.join() === 'day')).toBe(true);
  await page.goto('/citizen/?theme=dark&lang=ru');
  const dark = await cards();
  expect(new Set(dark.map(({ ground }) => ground)).size).toBe(6);
  expect(dark.every(({ ground, shown }, i) => shown.join() === 'night' && ground !== light[i].ground)).toBe(true);
});

test('every situation has its own picture, by day and by night, for the card and for the head of its page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?present=1&theme=light&lang=ru#/life');
  await expect(page.locator('#lifeAll .life-scene')).toHaveCount(64);
  const cards = await page.locator('#lifeAll .life-scene').evaluateAll(async (items) => Promise.all(items.map(async (card) => {
    const sizes = await Promise.all([...card.querySelectorAll('.life-scene__art')].map(async ({ src }) => {
      const picture = new Image();
      picture.src = src;
      await picture.decode().catch(() => {});
      return `${picture.naturalWidth}x${picture.naturalHeight}`;
    }));
    return { id: card.hash.split('/')[2], src: card.querySelector('img').src, sizes, ground: getComputedStyle(card).backgroundColor };
  })));
  expect(cards.filter(({ sizes }) => sizes.join() !== '1200x1600,1200x1600').map(({ id }) => id)).toEqual([]);
  expect(new Set(cards.map(({ src }) => src)).size).toBe(64);
  // the six pastels of the guide, and no colour twice in a row
  expect(new Set(cards.map(({ ground }) => ground)).size).toBe(6);
  const people = await page.locator('.life-set').first().locator('.life-scene').count();
  for (const list of [cards.slice(0, people), cards.slice(people)]) {
    expect(list.filter(({ ground }, i) => i && ground === list[i - 1].ground).map(({ id }) => id)).toEqual([]);
  }
  const heads = await page.evaluate(async (ids) => {
    const out = [];
    for (const id of ids) {
      location.hash = `#/life/${id}`;
      while (document.querySelector('.life-toc a')?.hash.split('/')[2] !== id) await new Promise((next) => setTimeout(next, 5));
      const loaded = await Promise.all([...document.querySelectorAll('.life-hero__art')].map(async ({ src }) => {
        const picture = new Image();
        picture.src = src;
        await picture.decode().catch(() => {});
        return picture.naturalWidth === 1200;
      }));
      if (loaded.join() !== 'true,true') out.push(id);
    }
    return out;
  }, cards.map(({ id }) => id));
  expect(heads).toEqual([]);
});

test('the words of every card stay above the thing, on a computer and on a phone', async ({ page }) => {
  for (const [width, lang] of [[1440, 'ru'], [1100, 'tg'], [390, 'tg'], [320, 'ru']]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/citizen/?present=1&theme=light&lang=${lang}#/life`);
    await expect(page.locator('#lifeAll .life-scene')).toHaveCount(64);
    // a thing is at most 0.82 of the card's width tall (docs/life-events-card-design-guide.md)
    const covered = await page.locator('#lifeAll .life-scene').evaluateAll((items) => items.filter((card) => {
      const box = card.getBoundingClientRect();
      const words = [...card.querySelectorAll('.life-scene__copy > *')].filter((line) => line.getClientRects().length).at(-1).getBoundingClientRect();
      return words.bottom > box.bottom - box.width * .82;
    }).map((card) => card.hash));
    expect(covered, `${lang} ${width}`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  }
});

test('a situation page holds at phone width: no overflow, steps use the full width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/citizen/?theme=light&lang=tg#/life/biz');
  await expect(page.locator('#lifeTitle')).toHaveText('Оғози соҳибкорӣ');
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
  // two cards side by side, the third would sit alone
  await expect(related.locator('.life-scene:visible')).toHaveCount(2);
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
