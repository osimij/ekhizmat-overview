import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const routes = ['/', '/citizen/', '/mobile/', '/tson/', '/ministry/', '/admin/', '/admin/services.html', '/admin/forms.html', '/admin/form-builder.html', '/admin/new-service.html', '/admin/builder.html', '/admin/review.html', '/design-system/styleguide.html'];

for (const route of routes) {
  test(`${route} loads without page errors`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });
    const response = await page.goto(route, { waitUntil: 'networkidle' });
    expect(response?.ok()).toBeTruthy();
    await expect(page.locator('body')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('every platform and nested scroll surface uses the shared subtle scrollbar', async ({ page }) => {
  const platformRoutes = ['/', '/citizen/', '/mobile/', '/tson/', '/ministry/', '/admin/', '/design-system/styleguide.html'];
  for (const route of platformRoutes) {
    await page.goto(`${route}?theme=light`);
    const style = await page.locator('html').evaluate((element) => ({
      width: getComputedStyle(element).scrollbarWidth,
      color: getComputedStyle(element).scrollbarColor,
      webkitWidth: getComputedStyle(element, '::-webkit-scrollbar').width,
    }));
    /* the sanctioned portal exception (design-guide §5): the citizen portal
       hides its bars, page and inner rows alike, from the shared foundation */
    if (route === '/citizen/') {
      expect(style.width, route).toBe('none');
      const inner = await page.locator('#cats, .moments').evaluateAll((elements) =>
        elements.map((element) => getComputedStyle(element).scrollbarWidth),
      );
      expect(new Set(inner), route).toEqual(new Set(['none']));
      continue;
    }
    expect(style.width, route).toBe('thin');
    expect(style.color, route).not.toBe('auto');
    expect(style.webkitWidth, route).toBe('6px');
  }

  await page.goto('/mobile/?theme=light');
  const mobileWidths = await page.locator('.mobile-scroll, .moment-scroll, .filter-row').evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).scrollbarWidth),
  );
  expect(new Set(mobileWidths)).toEqual(new Set(['thin']));

  await page.goto('/admin/builder.html?theme=light');
  const builderWidths = await page.locator('[data-form-workspace] main, [data-form-workspace] aside').evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).scrollbarWidth),
  );
  expect(new Set(builderWidths)).toEqual(new Set(['thin']));
  await page.goto('/design-system/styleguide.html?theme=light');
  const sample = await page.locator('.sg-scroll-demo').evaluate((element) => ({
    width: getComputedStyle(element).scrollbarWidth,
    scrollable: element.scrollHeight > element.clientHeight,
  }));
  expect(sample).toEqual({ width: 'thin', scrollable: true });
});

test('nothing rubber-bands under a mouse or trackpad, on every platform', async ({ page }) => {
  const platformRoutes = ['/', '/citizen/', '/mobile/', '/tson/', '/ministry/', '/admin/', '/admin/services.html',
    '/admin/forms.html', '/admin/builder.html', '/admin/form-builder.html', '/admin/new-service.html', '/admin/review.html',
    '/design-system/styleguide.html'];
  for (const route of platformRoutes) {
    await page.goto(`${route}?theme=light`);
    const behavior = await page.evaluate(() => [document.documentElement, document.body].map((element) => {
      const style = getComputedStyle(element);
      return [style.overscrollBehaviorY, style.overscrollBehaviorX];
    }));
    // vertical edges stop dead; horizontal stays free for two-finger back/forward
    expect(behavior, route).toEqual([['none', 'auto'], ['none', 'auto']]);
  }
  await page.goto('/admin/services.html?theme=light');
  await expect(page.locator('aside nav')).toHaveCSS('overscroll-behavior-y', 'none');
});

test('a vertical wheel over a sideways row or a console body still scrolls the page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const wheelOver = async (selector) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(selector).first().scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    await page.locator(selector).first().hover();
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before);
  };
  await page.goto('/citizen/?lang=ru&theme=light');
  await wheelOver('.moments');
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/citizen/?lang=ru&theme=light');
  await wheelOver('#cats');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/admin/services.html?theme=light');
  await wheelOver('main');
});

test.describe('on a touch phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('the page keeps its native bounce and pull-to-refresh', async ({ page }) => {
    await page.goto('/citizen/?theme=light');
    expect(await page.evaluate(() => matchMedia('(pointer: fine)').matches)).toBe(false);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY)).toBe('auto');
  });
});

test('launcher exposes exactly four real platform links', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('.platform-card');
  await expect(cards).toHaveCount(4);
  await expect(cards.evaluateAll(elements => elements.map(element => element.getAttribute('href')))).resolves.toEqual([
    '/citizen/',
    '/tson/',
    '/ministry/',
    '/admin/',
  ]);
});

test('shared brand assets use the uploaded agency logo geometry', async () => {
  const [sourceSvg, standalone, sprite] = await Promise.all([
    readFile(new URL('../../agency-logo.svg', import.meta.url), 'utf8'),
    readFile(new URL('../../design-system/assets/logo.svg', import.meta.url), 'utf8'),
    readFile(new URL('../../design-system/assets/icons.svg', import.meta.url), 'utf8'),
  ]);
  const paths = (svg) => [...svg.matchAll(/<path d="([^"]+)"/g)].map((match) => match[1]);
  const symbol = sprite.match(/<symbol id="i-logo"[\s\S]*?<\/symbol>/)[0];
  expect(paths(standalone)).toEqual(paths(sourceSvg));
  expect(paths(symbol)).toEqual(paths(sourceSvg));
  expect(standalone.match(/<svg[^>]*viewBox="([^"]+)"/)[1]).toBe('0 0 112 105');
  expect(symbol.match(/viewBox="([^"]+)"/)[1]).toBe('0 0 112 105');
});

test('brand logo uses the design-system light blue in dark mode', async ({ page }) => {
  await page.goto('/?theme=dark');
  const color = await page.locator('.brand-lockup use').evaluate(element => getComputedStyle(element).color);
  expect(color).toBe('rgb(103, 179, 255)');
});

test('canonical stroke icons never fall back to a black SVG fill', async ({ page }) => {
  await page.goto('/');
  const launcherFills = await page.locator('.platform-icon svg').evaluateAll(elements =>
    elements.map(element => getComputedStyle(element).fill),
  );
  expect(launcherFills).toEqual(['none', 'none', 'none', 'none']);

  await page.goto('/citizen/');
  const citizenFills = await page.locator('.cat .tile svg').evaluateAll(elements =>
    elements.map(element => getComputedStyle(element).fill),
  );
  expect(new Set(citizenFills)).toEqual(new Set(['none']));
});

test('citizen category tiles show every group in an aligned 3×4 grid', async ({ page }) => {
  await page.setViewportSize({ width: 1512, height: 982 });
  await page.goto('/citizen/?lang=ru&theme=light');
  // all twelve groups, catch-all last, no disclosure (Figma landing 17:4782)
  await expect(page.locator('#cats .cat')).toHaveCount(12);
  await expect(page.locator('#cats .cat').last()).toHaveText('Другие услуги');
  await expect(page.locator('#cats .cat').nth(7)).toHaveText('Транспорт и права');
  await expect(page.locator('[data-cats-more]')).toHaveCount(0);
  const tiles = await page.locator('#cats .cat').evaluateAll((elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    const icon = element.querySelector('.tile').getBoundingClientRect();
    const title = element.querySelector('span:last-child');
    return {
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      top: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      iconWidth: Math.round(icon.width),
      iconCenterOffset: Math.round((icon.top + icon.height / 2) - (rect.top + rect.height / 2)),
      titleLines: Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)),
      titleOverflows: title.scrollWidth > title.clientWidth,
    };
  }));
  const rows = [...new Set(tiles.map(({ top }) => top))];
  expect(rows).toHaveLength(3);
  for (const row of rows) {
    const inRow = tiles.filter(({ top }) => top === row);
    expect(inRow).toHaveLength(4);
    expect(new Set(inRow.map(({ height }) => height)).size).toBe(1);
  }
  // columns share a width, and each column keeps its edges across the rows
  expect(new Set(tiles.map(({ width }) => width)).size).toBe(1);
  for (let column = 0; column < 4; column += 1) {
    expect(tiles[column].left).toBe(tiles[column + 4].left);
    expect(tiles[column].left).toBe(tiles[column + 8].left);
  }
  // the grid ends where the search field ends
  const search = await page.locator('.hero-in > .search').evaluate((element) => Math.round(element.getBoundingClientRect().right));
  expect(tiles[3].right).toBe(search);
  expect(tiles.every(({ iconWidth }) => iconWidth === 28)).toBe(true); // a bare hued pictogram, no well
  expect(tiles.every(({ iconCenterOffset }) => Math.abs(iconCenterOffset) <= 1)).toBe(true);
  expect(Math.max(...tiles.map(({ titleLines }) => titleLines))).toBeLessThanOrEqual(2);
  expect(tiles.some(({ titleOverflows }) => titleOverflows)).toBe(false);
});

test('every platform renders in NavJovid from one local file', async ({ page }) => {
  const fonts = [];
  page.on('request', request => {
    if (request.resourceType() === 'font') fonts.push(new URL(request.url()));
  });
  const platforms = ['/', '/citizen/', '/mobile/', '/tson/', '/ministry/', '/admin/', '/design-system/styleguide.html'];
  for (const route of platforms) {
    fonts.length = 0;
    await page.goto(`${route}?present=1&theme=light&lang=tg`, { waitUntil: 'networkidle' });
    await expect(page.locator('body')).toHaveCSS('font-family', /^"?NavJovid"?[, ]/);
    const faces = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter(face => face.family.replace(/["']/g, '') === 'NavJovid').map(face => face.status);
    });
    expect(faces, route).toEqual(['loaded']);
    const weights = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return ['regular', 'semimedium', 'medium', 'semibold'].map(name =>
        root.getPropertyValue('--weight-' + name).trim());
    });
    expect(weights, route).toEqual(['400', '500', '530', '600']);
    // the preload and the @font-face name the same file, so it is fetched once
    expect(fonts.filter(url => /NavJovid/.test(url.pathname)), route).toHaveLength(1);
    expect(fonts.filter(url => /inter|google/i.test(url.href)).map(String), route).toEqual([]);
  }
});

test('the portal serves one local variable font for Tajik, Russian and English', async ({ page }) => {
  const fonts = [];
  page.on('request', request => {
    if (request.resourceType() === 'font') fonts.push(new URL(request.url()));
  });
  await page.goto('/citizen/?lang=tg');
  await expect(page.locator('#heroTitle')).toBeVisible();
  await expect(page.locator('#heroTitle')).toHaveCSS('font-weight', '530');
  const faces = await page.evaluate(async () => {
    const text = 'Ғғ Ӣӣ Ққ Ӯӯ Ҳҳ Ҷҷ Душанбе Москва English';
    await document.fonts.ready;
    const loaded = await document.fonts.load('600 16px NavJovid', text);
    return loaded.map(face => [face.family, face.weight, face.status]);
  });
  expect(faces).toEqual([['NavJovid', '300 800', 'loaded']]);
  expect(fonts).toHaveLength(1);
  expect(fonts[0].origin).toBe(new URL(page.url()).origin);
  expect(fonts[0].pathname).toMatch(/NavJovid-UI.*\.woff2$/);
  for (const selector of ['#heroTitle', '#searchInput', '#loginBtn']) {
    await expect(page.locator(selector)).toHaveCSS('font-family', /^"?NavJovid"?[, ]/);
  }
});

test('every interface keeps visible controls named and within the viewport', async ({ page }) => {
  test.slow();
  for (const route of routes) {
    await page.goto(`${route}?present=1&theme=light&lang=tg`, { waitUntil: 'networkidle' });
    const audit = await page.evaluate(() => {
      const isVisible = (element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0' && rect.width > 0 && rect.height > 0;
      };
      const hasReferencedText = (element, attribute) => (element.getAttribute(attribute) || '')
        .split(/\s+/)
        .filter(Boolean)
        .some((id) => document.getElementById(id)?.textContent.trim());
      const hasName = (element) => {
        if ((element.getAttribute('aria-label') || '').trim()) return true;
        if (hasReferencedText(element, 'aria-labelledby')) return true;
        if ((element.textContent || '').trim()) return true;
        if (element instanceof HTMLInputElement && ['button', 'submit', 'reset'].includes(element.type) && element.value.trim()) return true;
        if (element.closest('label')) return true;
        if (element.id && document.querySelector(`label[for="${CSS.escape(element.id)}"]`)) return true;
        return false;
      };
      const describe = (element) => {
        const id = element.id ? `#${element.id}` : '';
        const classes = [...element.classList].slice(0, 2).map((name) => `.${name}`).join('');
        return `${element.tagName.toLowerCase()}${id}${classes}`;
      };
      const controls = [...document.querySelectorAll('input:not([type="hidden"]), select, textarea')]
        .filter(isVisible)
        .filter((element) => !hasName(element))
        .map(describe);
      const actions = [...document.querySelectorAll('button, a[href]')]
        .filter(isVisible)
        .filter((element) => !hasName(element))
        .map(describe);
      const negativeTracking = [...document.querySelectorAll('body *')]
        .filter(isVisible)
        .filter((element) => !element.matches('.login__brand b, #heroTitle'))
        .filter((element) => Number.parseFloat(getComputedStyle(element).letterSpacing) < 0)
        .map(describe);
      const mismatchedActionHeights = [...document.querySelectorAll('.login__actions, .j-acts, .pv-foot, .modal__foot, .ekh-dialog__actions, .s-result__foot')]
        .filter(isVisible)
        .map((group) => {
          const buttons = [...group.querySelectorAll(':scope > .btn:not(.btn--icon)')].filter(isVisible);
          const heights = buttons.map((button) => Math.round(button.getBoundingClientRect().height));
          return heights.length > 1 && Math.max(...heights) - Math.min(...heights) > 1
            ? `${describe(group)}: ${heights.join(',')}`
            : null;
        })
        .filter(Boolean);
      return {
        unnamed: [...controls, ...actions],
        negativeTracking,
        mismatchedActionHeights,
        horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
      };
    });
    expect(audit.unnamed, `${route} has unnamed visible controls`).toEqual([]);
    expect(audit.negativeTracking, `${route} has visible text with negative letter spacing`).toEqual([]);
    expect(audit.mismatchedActionHeights, `${route} has mismatched sibling action heights`).toEqual([]);
    expect(audit.horizontalOverflow, `${route} overflows horizontally`).toBeLessThanOrEqual(1);
  }
});

test('launcher theme and language follow navigation', async ({ page }) => {
  await page.goto('/');
  await page.locator('#langToggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await page.locator('#themeToggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('.platform-card--citizen').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('citizen search, sign-in dialog and shared switcher work', async ({ page }) => {
  await page.goto('/citizen/');
  await page.locator('#searchInput').fill('шиноснома');
  await expect(page.locator('#searchPop')).toHaveClass(/open/);
  await page.locator('#loginBtn').click();
  await expect(page.locator('#loginOverlay')).toHaveClass(/is-open/);
  await expect(page.locator('#loginPhone')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#loginOverlay')).not.toHaveClass(/open/);
  await expect(page.locator('[data-shared-platform-switcher]')).toBeVisible();
});

test('admin registry to builder route remains intact', async ({ page }) => {
  await page.goto('/admin/services.html');
  await page.getByRole('link', { name: 'Новая услуга' }).click();
  await expect(page).toHaveURL(/admin\/services\/new/);
  await page.goBack();
  await page.getByRole('list', { name: 'Реестр услуг' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/admin\/services\/builder\?serviceId=/);
  await expect(page.getByRole('radiogroup', { name: 'Разделы услуги' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Шаги формы' })).toBeVisible();
});

test('ministry and TSON boot their operational gates', async ({ page }) => {
  await page.goto('/ministry/');
  await expect(page.locator('#root')).not.toBeEmpty();
  await expect(page.locator('[data-shared-platform-switcher]')).toBeVisible();
  await page.goto('/tson/');
  await expect(page.locator('#screen')).not.toBeEmpty();
  await expect(page.locator('[data-shared-platform-switcher]')).toBeVisible();
  await expect(page.locator('.fatal')).toHaveCount(0);
  await expect(page.getByText('АРМ не запустился', { exact: false })).toHaveCount(0);
});

test('developer mode can reset only the current platform demo state', async ({ page }) => {
  await page.goto('/admin/?dev=1&lang=ru');
  await page.evaluate(() => localStorage.setItem('ekh.admin.rail', '1'));
  const tools = page.locator('[data-demo-tools]');
  await expect(tools).toBeVisible();
  await tools.getByRole('button', { name: 'Сбросить платформу' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('ekh.admin.rail'))).toBeNull();
});
