import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

/* Everything in the portal's workbook (docs/portal-catalogue) is on the site, in Tajik, Russian and English. */

const root = new URL('../../docs/portal-catalogue/', import.meta.url);
const catalogue = JSON.parse(await readFile(new URL('catalogue.json', root), 'utf8'));
const table = async (name) => (await readFile(new URL(name, root), 'utf8')).trim().split('\n').slice(1).map((line) => line.split('\t'));
const english = new Map(await table('english-names.tsv'));
const agencies = await table('agencies.tsv');
const LANGS = ['ru', 'tg', 'en'];
const sorted = (items) => [...items].sort();

for (const lang of LANGS) {
  test(`every category, subcategory and service is listed (${lang})`, async ({ page }) => {
    await page.goto(`/citizen/?lang=${lang}&theme=light#/category/docs`);
    const seen = {};
    for (const audience of ['person', 'biz']) {
      const listed = await page.evaluate((acct) => {
        document.querySelector(`[data-acct="${acct}"]`).click();
        return [...document.querySelectorAll('.cp-link')].map(({ dataset }) => {
          document.querySelector(`.cp-link[data-cat="${dataset.cat}"]`).click();
          return {
            title: document.querySelector('#cpTitle').textContent,
            groups: [...document.querySelectorAll('#cpList .svc-group')].map((group) => ({
              name: group.querySelector('h2').textContent.trim(),
              services: [...group.querySelectorAll('.svc-row')].map((row) => [row.hash.split('/').pop(), row.querySelector('b').title]),
            })),
          };
        });
      }, audience);
      expect(listed.map((c) => c.title)).toEqual(catalogue.categories.map((c) => c[lang]));
      for (const { title, groups } of listed) {
        for (const { name, services } of groups) {
          const found = ((seen[title] ??= {})[name] ??= new Map());
          services.forEach(([key, service]) => found.set(key, service));
        }
      }
    }
    // a service for citizens only, or for business only, counts once
    let total = 0;
    for (const category of catalogue.categories) {
      expect(sorted(Object.keys(seen[category[lang]]))).toEqual(sorted(category.subcategories.map((s) => s[lang])));
      for (const sub of category.subcategories) {
        const expected = catalogue.services.filter((s) => s.category === category.ru && s.subcategory === sub.ru);
        const names = [...seen[category[lang]][sub[lang]].values()];
        total += names.length;
        expect(names).toHaveLength(expected.length);
        if (lang === 'ru') expect(sorted(names)).toEqual(sorted(expected.map((s) => s.name)));
        if (lang === 'en') expect(sorted(names)).toEqual(sorted(expected.map((s) => english.get(s.code))));
        if (lang === 'tg') expect(names.filter((name) => !name || expected.some((s) => s.name === name))).toEqual([]);
      }
    }
    expect(total).toBe(928);
  });

  test(`every life situation opens a page with its steps and services (${lang})`, async ({ page }) => {
    await page.goto(`/citizen/?lang=${lang}&theme=light#/life`);
    // a short word holds on to the next one, a very long one may carry a soft hyphen
    const plain = (texts) => texts.map((text) => text.replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim());
    const titles = plain(await page.locator('#lifeAll .life-scene__title').evaluateAll((all) => all.map((title) => title.textContent)));
    expect(titles).toHaveLength(64);
    expect(catalogue.situations.map((s) => s[lang]).filter((name) => !titles.includes(name))).toEqual([]);

    const pages = await page.evaluate(async () => {
      const names = new Map();
      const key = (text) => {
        let h = 2166136261;
        for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
        return (h >>> 0).toString(36);
      };
      Object.values(window.EKHIZMAT_DATA).flat().forEach((g) => g.subs.forEach((s) => s.items.forEach((it) => names.set(key(`${it[0]}|${it[1]}`), it[3]))));
      const out = [];
      for (const hash of [...document.querySelectorAll('#lifeAll .life-scene')].map((card) => card.hash)) {
        location.hash = hash;
        while (!document.querySelector('#lifeTitle') || document.querySelector('.life-toc a')?.hash.split('/')[2] !== hash.split('/')[2]) {
          await new Promise((next) => setTimeout(next, 5));
        }
        out.push({
          title: document.querySelector('#lifeTitle').textContent,
          steps: [...document.querySelectorAll('.life-step h2, .life-rest h3')].map((h) => (h.querySelector('.sr-only')?.remove(), h.textContent)),
          written: Boolean(document.querySelector('.life-step__text')),
          services: [...document.querySelectorAll('.life-body .life-svc')].map((a) => names.get(a.hash.split('/').pop())).filter(Boolean),
        });
      }
      return out;
    });
    const nameOf = new Map(catalogue.services.map((s) => [s.code, s.name]));
    for (const situation of catalogue.situations) {
      const shown = pages.find((p) => plain([p.title])[0] === situation[lang]);
      expect(shown, situation.ru).toBeTruthy();
      // a hand-written page tells the steps in its own words; the others use the workbook's
      if (!shown.written) expect(plain(shown.steps)).toEqual(situation.steps.map((s) => s[lang]));
      const missing = situation.steps.flatMap((s) => s.services).map((code) => nameOf.get(code)).filter((name) => !shown.services.includes(name));
      expect(missing, situation.ru).toEqual([]);
    }
  });

  test(`the 25 document types filter the catalogue and name the result (${lang})`, async ({ page }) => {
    await page.goto(`/citizen/?lang=${lang}&theme=light#/category/docs`);
    const counts = await page.evaluate(() => {
      const services = {};
      for (const acct of ['person', 'biz']) {
        document.querySelector(`[data-acct="${acct}"]`).click();
        for (const { dataset } of [...document.querySelectorAll('.cp-link')]) {
          document.querySelector(`.cp-link[data-cat="${dataset.cat}"]`).click();
          const select = document.querySelector('#cpType');
          for (const { value, text } of [...select.options].slice(1)) {
            select.value = value;
            select.dispatchEvent(new Event('change'));
            document.querySelectorAll('#cpList .svc-row').forEach((row) => (services[text] ??= new Set()).add(row.hash.split('/').pop()));
          }
        }
      }
      return Object.fromEntries(Object.entries(services).map(([name, keys]) => [name, keys.size]));
    });
    expect(counts).toEqual(Object.fromEntries(catalogue.documentTypes.map((type) => [type[lang], type.services])));
  });
}

test('an English page has no Russian or Tajik words in service and agency names', async ({ page }) => {
  expect([...english.values(), ...agencies.map(([, , name]) => name)].filter((name) => !name || /[а-яё]/i.test(name))).toEqual([]);
  await page.goto('/citizen/?lang=en&theme=light#/category/utilities');
  await page.locator('#cpList .svc-row').first().click();
  await expect(page.locator('#svcTitle')).toBeVisible();
  expect(await page.locator('#svcRoot').textContent()).not.toMatch(/[а-яё]/i);
});

test('the English account, guest and situation screens have no Russian or Tajik words', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ekh.citizen.auth', '1'));
  await page.goto('/citizen/?lang=en&theme=light');
  await expect(page.locator('#lifeRoot')).toBeAttached();
  const left = await page.evaluate(async () => {
    // people's names, document numbers and the language menu stay as they are
    const own = /Раҳимов|^[А-ЯЁ]$|^[А-Я]{1,2} \d+|№АН-|Русский|Тоҷикӣ/;
    const found = new Set();
    const read = (where) => {
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const { textContent, parentElement } = walk.currentNode;
        const text = textContent.trim();
        if (/[а-яёғӣқӯҳҷ]/i.test(text) && !own.test(text) && !parentElement.closest('script, style') && parentElement.getClientRects().length) found.add(`${where}: ${text}`);
      }
    };
    const panes = ['data', 'docs', 'apps', 'payments', 'contact', 'family', 'security', 'access'].map((pane) => `#/profile/${pane}`);
    for (const acct of ['person', 'biz', 'guest']) {
      document.querySelector(`[data-acct="${acct}"]`)?.click();
      const routes = ['#/', '#/help', '#/news', '#/life', '#/life/home', '#/life/bank', ...(acct === 'person' ? ['#/journey', '#/notifs', ...panes] : [])];
      for (const hash of routes) {
        location.hash = hash;
        await new Promise((next) => setTimeout(next, 60));
        read(`${acct} ${hash}`);
      }
    }
    return [...found];
  });
  expect(left).toEqual([]);
});

test('document types are listed most common in the category first, with «Другое» last', async ({ page }) => {
  await page.goto('/citizen/?lang=ru&theme=light#/category/docs');
  const lists = await page.evaluate(() => [...document.querySelectorAll('.cp-link')].map(({ dataset }) => {
    document.querySelector(`.cp-link[data-cat="${dataset.cat}"]`).click();
    const select = document.querySelector('#cpType');
    return [...select.options].slice(1).map(({ value, text }) => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
      return [text, document.querySelectorAll('#cpList .svc-row').length];
    });
  }));
  expect(lists).toHaveLength(24);
  for (const list of lists) {
    const other = list.findIndex(([name]) => name === 'Другое');
    if (other >= 0) expect(other).toBe(list.length - 1);
    const counts = list.filter(([name]) => name !== 'Другое').map(([, n]) => n);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  }
});

test('a document type filter is linkable and clears with the search', async ({ page }) => {
  await page.goto('/citizen/?lang=ru&theme=light&doc=licence#/category/trade');
  await expect(page.locator('#cpType')).toHaveValue('licence');
  const rows = page.locator('#cpList .svc-row b');
  expect((await rows.allTextContents()).filter((name) => !name.startsWith('Лицензия'))).toEqual([]);
  await page.locator('#cpType').selectOption('all');
  await expect(page).not.toHaveURL(/doc=/);
  await page.locator('#cpType').selectOption({ label: 'Разрешение' });
  await expect(page).toHaveURL(/doc=permit/);
  // the filter belongs to its category
  await page.locator('.cp-link[data-cat="tax"]').click();
  await expect(page.locator('#cpType')).toHaveValue('all');
  // an unknown value is ignored
  await page.goto('/citizen/?lang=ru&theme=light&doc=nope#/category/trade');
  await expect(page.locator('#cpType')).toHaveValue('all');
});

test('the filters stand beside the search, which keeps one width', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/citizen/?lang=ru&theme=light#/category/family');
  const type = page.locator('#cpTypes'), cost = page.locator('#cpFilters');
  const search = page.locator('.cp-search');
  const row = async () => {
    const [s, t, c] = await Promise.all([search, type, cost].map((el) => el.boundingBox()));
    expect([t.y, t.height, c.y, c.height]).toEqual([s.y, s.height, s.y, s.height]);
    expect(t.x).toBeGreaterThan(s.x + s.width);
    expect(c.x).toBeGreaterThan(t.x + t.width);
    return { search: s, type: t.x };
  };
  const before = await row();
  // the label is part of the control: the select lies over all of it
  for (const label of ['label[for="cpType"]', 'label[for="cpPay"]']) {
    expect(await page.locator(label).evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2).id;
    })).toBe(label.slice(11, -2));
  }
  await page.locator('#cpType').selectOption({ label: 'Справка или выписка' });
  await page.locator('#cpPay').selectOption('paid');
  await expect(type).toContainText('Справка или выписка');
  await expect(cost.locator('.cp-filters__value')).toHaveText('Платные');
  expect(await row()).toEqual(before);
  // another category starts without filters, and the buttons say so
  await page.locator('.cp-link[data-cat="land"]').click();
  await expect(page.locator('.cp-filters__value')).toHaveText(['Все', 'Все']);
  expect(await row()).toEqual(before);
  // where every service has the same fee there is one filter, in the same space
  await page.locator('.cp-link[data-cat="transport"]').click();
  await expect(cost).toBeHidden();
  expect({ search: await search.boundingBox(), type: (await type.boundingBox()).x }).toEqual(before);
  expect(before.search.width).toBe(576);
  await page.setViewportSize({ width: 1280, height: 800 });
  expect((await search.boundingBox()).width).toBe(576);
  // a column too narrow for both puts the filters under the search
  await page.setViewportSize({ width: 900, height: 900 });
  const narrow = await search.boundingBox();
  expect((await type.boundingBox()).y).toBeGreaterThan(narrow.y + narrow.height);
});

test('a business situation opens its services in the citizens’ view too', async ({ page }) => {
  await page.goto('/citizen/?lang=ru&theme=light#/life/bank');
  await expect(page.locator('#lifeTitle')).toHaveText('Банк, страхование и финансовые услуги');
  const step = page.locator('#life-s1');
  await expect(step.locator('.life-svc:visible')).toHaveCount(6);
  await step.locator('summary').click();
  await expect(step.locator('.life-svc:visible')).toHaveCount(14);
  await step.locator('.life-svc').first().click();
  await expect(page.locator('#svcTitle')).toContainText('Лицензия');
});
