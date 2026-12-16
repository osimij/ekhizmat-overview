import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

// Exercise the same offline artifact the designer opens, including actual downloads.
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(6000);
  const id = (name) => page.locator('#' + name);
  async function download(button) {
    const next = page.waitForEvent('download');
    await button.click();
    return (await next).path();
  }
  await page.goto(new URL('../Type%20Studio.html', import.meta.url).href);
  await page.waitForFunction(() =>
    [...document.fonts].some((f) => f.family.startsWith('Studio') && f.status === 'loaded'),
  );
  assert.equal(await id('family').inputValue(), 'NavJovid');
  assert.equal(await id('selectedLetter').innerText(), 'a');
  const newA = await page.locator('.shape').getAttribute('d');
  await id('family').selectOption('Anor');
  assert.notEqual(await page.locator('.shape').getAttribute('d'), newA);
  await id('family').selectOption('Davr');
  const settleLayout = async () =>
    page.evaluate(async () => {
      const shell = document.querySelector('main');
      await Promise.all(shell.getAnimations().map((animation) => animation.finished));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  const toggle = async (name) => {
    await id(name).click();
    await settleLayout();
  };
  for (const picker of ['family', 'snap']) {
    const [inset, dy, appearance] = await id(picker).evaluate((node) => {
      const box = node.getBoundingClientRect(),
        arrow = node.parentElement.querySelector('svg').getBoundingClientRect();
      return [
        box.right - arrow.right,
        Math.abs(box.top + box.height / 2 - arrow.top - arrow.height / 2),
        getComputedStyle(node).appearance,
      ];
    });
    assert.equal(appearance, 'none');
    assert(inset >= 9 && dy < 1, 'Chevrons must be centered and inset');
  }
  const canvasBox = () => id('canvas').boundingBox();
  assert.equal(await id('toggleLibrary').getAttribute('aria-expanded'), 'false');
  assert(!(await id('library').isVisible()));
  assert(await id('inspector').isVisible());
  assert(await id('words').isVisible());
  const startingBox = await canvasBox();
  assert.equal(startingBox.x, 0);
  await toggle('toggleLibrary');
  assert(await id('library').isVisible());
  const initialBox = await canvasBox();
  assert(startingBox.width > initialBox.width + 200);
  // A trackpad scroll translates the view. Pressing and dragging selects points.
  const ink = page.locator('.shape');
  const dragFrom = async (x, y, dx, dy) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
  };
  const assertPan = async (before, dx, dy) => {
    const after = await ink.boundingBox();
    assert(Math.abs(after.x - before.x - dx) < 0.1 && Math.abs(after.y - before.y - dy) < 0.1);
    assert(Math.abs(after.width - before.width) < 0.1 && Math.abs(after.height - before.height) < 0.1);
    assert(await id('undo').isDisabled(), 'Panning must not create an edit');
  };
  await page.locator('[data-char="o"]').click();
  const roundLetter = await ink.boundingBox();
  const scrollCanvas = async (x, y, dx, dy) => {
    const before = await ink.getAttribute('d');
    await page.mouse.move(x, y);
    await page.mouse.wheel(dx, dy);
    await page.waitForFunction(
      (old) => document.querySelector('.shape').getAttribute('d') !== old,
      before,
    );
  };
  await scrollCanvas(
    roundLetter.x + roundLetter.width / 2,
    roundLetter.y + roundLetter.height / 2,
    -55,
    -24,
  );
  await assertPan(roundLetter, 55, 24);
  assert.equal(await id('fit').innerText(), '100%');
  await page.keyboard.press('0');
  await assertPan(roundLetter, 0, 0);
  const blankX = initialBox.x + 50,
    blankY = initialBox.y + 92;
  await page.locator('[data-point="0"]').click();
  const selectionLabel = await id('what').innerText();
  await scrollCanvas(blankX, blankY, -81, 0);
  await scrollCanvas(blankX, blankY, 0, -37);
  await assertPan(roundLetter, 81, 37);
  assert.equal(await id('what').innerText(), selectionLabel);
  await dragFrom(blankX, blankY, -30, 40);
  assert(await id('marquee').isVisible());
  assert.equal(await id('what').innerText(), 'Whole letter');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await assertPan(roundLetter, 81, 37);
  assert.equal(await id('what').innerText(), selectionLabel);
  await page.mouse.click(blankX, blankY);
  assert.equal(await id('what').innerText(), 'Whole letter');
  const assertClean = async () => {
    assert.equal(await id('proofMode').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(
      await id('canvas').evaluate((el) => [...el.children].map((child) => child.getAttribute('class'))),
      ['shape'],
    );
    assert(!(await id('feedback').isVisible()));
    assert(!(await id('marquee').isVisible()));
  };
  await assertClean();
  await assertPan(roundLetter, 81, 37);
  await dragFrom(blankX, blankY, 18, 11);
  await page.mouse.up();
  await assertPan(roundLetter, 99, 48);
  await assertClean();
  // A click on the glyph itself can resume editing, with nothing selected.
  await page.mouse.click(roundLetter.x + 99 + 25, roundLetter.y + 48 + roundLetter.height / 2);
  assert.equal(await id('nodes').getAttribute('aria-pressed'), 'true');
  assert.equal(await id('what').innerText(), 'Whole letter');
  assert((await page.locator('.handle').count()) > 0);
  await page.keyboard.press('0');
  const midX = roundLetter.x + roundLetter.width / 2;
  const midY = roundLetter.y + roundLetter.height / 2;
  const selectedCount = () => page.locator('.handle.chosen').count();
  const selectBox = async (x, y, endX, endY) => {
    await dragFrom(x, y, endX - x, endY - y);
    assert(await id('marquee').isVisible());
    await page.mouse.up();
    assert(!(await id('marquee').isVisible()));
    assert.equal(await id('nodes').getAttribute('aria-pressed'), 'true');
    await assertPan(roundLetter, 0, 0);
  };
  await selectBox(blankX, blankY, midX + 15, midY + 10);
  const first = await selectedCount();
  assert(first >= 2, 'Ordinary drag selects a group');
  await page.keyboard.down('Shift');
  await selectBox(
    midX,
    midY,
    roundLetter.x + roundLetter.width + 10,
    roundLetter.y + roundLetter.height + 10,
  );
  await page.keyboard.up('Shift');
  assert((await selectedCount()) > first, 'Shift adds another group');
  await selectBox(blankX, blankY, midX + 15, midY + 10);
  assert.equal(await selectedCount(), first, 'A fresh drag replaces the previous selection');
  await scrollCanvas(midX, midY, -16, 14);
  await assertPan(roundLetter, 16, -14);
  assert.equal(await selectedCount(), first);
  await page.keyboard.press('0');
  const beforePinch = await ink.boundingBox();
  await id('canvas').dispatchEvent('wheel', {
    deltaY: -20,
    ctrlKey: true,
    clientX: midX,
    clientY: midY,
  });
  const afterPinch = await ink.boundingBox();
  assert(afterPinch.width > beforePinch.width);
  assert(Math.abs(afterPinch.x + afterPinch.width / 2 - midX) < 1);
  assert.equal(await selectedCount(), first);
  await page.keyboard.press('0');
  await page.keyboard.down('Space');
  await dragFrom(roundLetter.x + 25, roundLetter.y + roundLetter.height / 2, -40, 26);
  await page.mouse.up();
  await page.keyboard.up('Space');
  await assertPan(roundLetter, -40, 26);
  // Moving one selected point after panning should translate the entire group equally.
  const selectedPositions = () =>
    page.locator('.handle.chosen').evaluateAll((points) =>
      points.map((point) => {
        const { x, y } = point.getBoundingClientRect();
        return [x, y];
      }),
    );
  const beforeMove = await selectedPositions();
  assert.equal(beforeMove.length, first);
  const grip = await page.locator('g:has(> .chosen) > .grip').first().boundingBox();
  await page.keyboard.down('Alt');
  await dragFrom(grip.x + grip.width / 2, grip.y + grip.height / 2, 24, 15);
  await page.mouse.up();
  await page.keyboard.up('Alt');
  const moved = await selectedPositions();
  assert.equal(moved.length, first);
  moved.forEach(([x, y], i) => {
    assert(Math.abs(x - beforeMove[i][0] - 24) < 1 && Math.abs(y - beforeMove[i][1] - 15) < 1);
  });
  await id('undo').click();
  await assertPan(roundLetter, -40, 26);
  await page.keyboard.press('0');
  await page.mouse.click(roundLetter.x + 25, roundLetter.y + roundLetter.height / 2);
  assert.match(await id('what').innerText(), /points/);
  await page.mouse.click(blankX, blankY);
  await assertClean();
  await page.mouse.click(blankX, blankY);
  // Exercise the touch hold timer with a real captured pointer and simulated touch type.
  await page.evaluate(() => {
    document.addEventListener(
      'pointerdown',
      (event) => Object.defineProperty(event, 'pointerType', { value: 'touch' }),
      { capture: true, once: true },
    );
  });
  await page.mouse.down();
  await id('marquee').waitFor({ state: 'visible' });
  await page.mouse.move(
    roundLetter.x + roundLetter.width / 2 + 15,
    roundLetter.y + roundLetter.height / 2 + 10,
  );
  await page.mouse.up();
  assert.match(await id('what').innerText(), /points/);
  await assertPan(roundLetter, 0, 0);
  await page.locator('[data-char="a"]').click();
  await page.locator('[data-point="0"]').click();
  await page.keyboard.press('ArrowLeft');
  const edit = await id('px').inputValue();
  await id('in').click();
  await toggle('toggleLibrary');
  assert(!(await id('library').isVisible()));
  assert(await id('inspector').isVisible());
  assert((await canvasBox()).width > initialBox.width + 200);
  await toggle('focusMode');
  assert(!(await id('inspector').isVisible()));
  assert(!(await id('proof').isVisible()));
  assert.equal((await canvasBox()).width, 1440);
  assert((await canvasBox()).height > initialBox.height + 100);
  const inFocus = await ink.boundingBox();
  await scrollCanvas(80, initialBox.y + 80, -63, 24);
  const afterPan = await ink.boundingBox();
  assert(Math.abs(afterPan.x - inFocus.x - 63) < 0.1 && Math.abs(afterPan.y - inFocus.y + 24) < 0.1);
  await page.keyboard.press('Backslash');
  await settleLayout();
  assert(!(await id('library').isVisible()));
  assert(await id('words').isVisible());
  assert(await id('inspector').isVisible());
  assert.equal(await id('px').inputValue(), edit);
  assert.equal(await id('fit').innerText(), '125%');
  await toggle('toggleLibrary');
  await toggle('toggleInspector');
  assert(!(await id('inspector').isVisible()));
  await toggle('toggleProof');
  assert(!(await id('words').isVisible()));
  await toggle('toggleProof');
  await toggle('toggleInspector');
  assert.deepEqual(await canvasBox(), initialBox);
  await id('undo').click();
  await id('fit').click();
  await id('family').selectOption('Monday38');
  await page.locator('[data-char="ҷ"]').click();
  await id('weight').fill('500');
  const grab = async (locator) => {
    const [x, y] = await locator.evaluate((node) => {
      const p = node.matches('.hit') ? node.getPointAtLength(node.getTotalLength() / 2) : new DOMPoint();
      const screen = new DOMPoint(p.x, p.y).matrixTransform(node.getScreenCTM());
      return [screen.x, screen.y];
    });
    await page.mouse.move(x, y);
    await page.mouse.down();
    return (dx, dy) => page.mouse.move(x + dx, y + dy);
  };
  const outline = () => page.locator('.shape').getAttribute('d');
  const point = page.locator('[data-point="0"]');
  const edge = page.locator('.hit[data-ci="0"][data-seg="0"]');
  const initial = await outline();
  const move = await grab(point);
  await move(-36, -4);
  assert.match(await id('targetName').innerText(), /Baseline/);
  assert.equal(await id('py').inputValue(), '0');
  await move(-36, -8);
  assert.equal(await id('py').inputValue(), '0', 'retain the snap through hand jitter');
  await page.keyboard.down('Alt');
  assert.notEqual(await id('py').inputValue(), '0');
  assert.equal(await page.locator('.magnetic-line').count(), 0);
  await move(-36, -4);
  await page.keyboard.up('Alt');
  assert.equal(await id('py').inputValue(), '0');
  await move(-36, -16);
  assert.notEqual(await id('py').inputValue(), '0');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert.equal(await outline(), initial);
  await id('magnet').uncheck();
  await (
    await grab(point)
  )(-36, -4);
  assert.notEqual(await id('py').inputValue(), '0');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await id('magnet').check();

  await id('bend').click();
  const grips = page.locator('.grip');
  const count = await grips.count();
  await (
    await grab(edge)
  )(-30, 5);
  assert.equal(await grips.count(), count + 1);
  await page.mouse.up();
  await id('export').click();
  await download(page.locator('#exportform button.primary'));
  await id('undo').click();
  assert.equal(await outline(), initial);
  await page.locator('[data-char="о"]').click();
  const handles = () =>
    grips.evaluateAll((els) => els.map((el) => el.parentElement.getAttribute('transform')));
  const before = await handles();
  await (
    await grab(edge)
  )(-5, 30);
  const diff = async () => (await handles()).filter((v, i) => v !== before[i]).length;
  assert.equal(await grips.count(), before.length);
  assert((await diff()) > 1, 'move the neighboring handles of a rounded outline');
  await page.keyboard.down('Alt');
  assert.equal(await diff(), 1, 'isolate the handle with Option');
  await page.keyboard.up('Alt');
  await page.mouse.up();
  await id('undo').click();
  assert.deepEqual(await handles(), before);

  await id('nodes').click();
  await page.locator('[data-char="ӣ"]').click();
  const accent = page.locator('.hit[data-ci="1"][data-seg="0"]');
  const centered = await outline();
  const macron = await grab(accent);
  await macron(4, 24);
  assert.match(await id('targetName').innerText(), /Centered/);
  const centeredX = await id('px').inputValue();
  await macron(30, 24);
  await page.mouse.up();
  assert.notEqual(await id('px').inputValue(), centeredX);
  await id('centerPart').click();
  assert.equal(await id('px').inputValue(), centeredX);
  await id('reset').click();
  assert.equal(await outline(), centered);
  await id('bend').click();
  await page.mouse.click(blankX, blankY);
  await assertClean();
  await page.mouse.click(blankX, blankY);
  assert.equal(await id('bend').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('p');
  await assertClean();
  await page.keyboard.press('p');
  assert.equal(await id('bend').getAttribute('aria-pressed'), 'true');
  await id('proofMode').click();
  await assertClean();
  await id('nodes').click();
  for (const [font, char] of [
    ['NavJovid', 'a'],
    ['Monday38', 'ҷ'],
    ['Davr', 'ҷ'],
    ['Anor', 'ӯ'],
  ]) {
    await id('family').selectOption(font);
    assert.equal(await page.locator('[data-char]').count(), 167);
    await page.locator('[data-char="' + char + '"]').click();
    const path = () => page.locator('.shape').getAttribute('d');
    const original = await path();
    const p = await page.locator('[data-point="0"]').boundingBox();
    const x = p.x + p.width / 2,
      y = p.y + p.height / 2;
    // Shift before and during a drag, with an off-grid anchor and a selected group.
    const position = async () => [
      Number(await id('px').inputValue()),
      Number(await id('py').inputValue()),
    ];
    await page.mouse.click(x, y);
    const [startX, startY] = await position();
    await page.keyboard.down('Shift');
    await page.mouse.down();
    await page.mouse.move(x + 40, y + 9);
    assert.equal((await position())[1], startY);
    assert.notEqual((await position())[0], startX);
    assert.equal(await page.locator('.snap-line').count(), 1);
    await page.keyboard.up('Shift');
    assert.notEqual((await position())[1], startY);
    await page.keyboard.down('Shift');
    assert.equal((await position())[1], startY);
    await page.mouse.move(x - 6, y + 42);
    assert.equal((await position())[0], startX);
    await page.mouse.move(x + 36, y + 31);
    const [endX, endY] = await position();
    assert.equal(endX - startX, startY - endY);
    await page.mouse.up();
    await page.keyboard.up('Shift');
    assert.equal(await page.locator('.snap-line').count(), 0);
    await id('undo').click();
    assert.equal(await path(), original);
    await page.mouse.click(x, y);
    const q = await page.locator('[data-point="1"]').boundingBox();
    await page.keyboard.down('Shift');
    await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2);
    assert.equal(await id('what').innerText(), '2 points');
    await page.keyboard.up('Shift');
    await id('snap').selectOption('25');
    const width = await id('sw').inputValue();
    const groupY = (await position())[1];
    await page.keyboard.down('Shift');
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 30, y - 5);
    await page.mouse.up();
    await page.keyboard.up('Shift');
    assert.equal(await id('sw').inputValue(), width);
    assert.equal((await position())[1], groupY);
    await id('undo').click();
    await id('snap').selectOption('1');
    assert.equal(await path(), original);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 18, y + 8, { steps: 5 });
    await page.mouse.up();
    const changed = await path();
    assert.notEqual(original, changed);
    await id('undo').click();
    assert.equal(await path(), original);
    await id('redo').click();
    assert.equal(await path(), changed);
    await id('right').fill('150');
    await id('right').press('Enter');
    await id('export').click();
    await id('exportname').fill(font + ' Example');
    const data = await readFile(await download(page.locator('#exportform button.primary')));
    assert.equal(data.readUInt32BE(0), 0x10000);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += data.readUInt32BE(i);
    assert.equal(sum >>> 0, 0xb1b0afba);
  }
  await id('words').fill('Ҳуҷҷатҳо · Мои документы · My documents');
  const project = await download(id('save'));
  await page.reload();
  await id('file').setInputFiles(project);
  await page.waitForFunction(() => document.getElementById('selectedLetter').textContent === 'ӯ');
  const restored = await download(id('save'));
  assert.deepEqual(
    JSON.parse(await readFile(project, 'utf8')),
    JSON.parse(await readFile(restored, 'utf8')),
  );
  // A project saved under the working name must keep the edited letter and active family.
  for (const previous of ['Pereval', 'Anor38']) {
    const prior = JSON.parse(await readFile(project, 'utf8'));
    prior.family = previous;
    prior.letter = 'a';
    const current = prior.edits.NavJovid;
    delete prior.navJovidMap;
    // Old Latin a was glyph 130. The release uses 129.
    assert.deepEqual(Object.keys(current), ['129']);
    prior.edits[previous] = { 130: current[129] };
    delete prior.edits.NavJovid;
    assert(Object.keys(prior.edits[previous]).length > 0);
    await page.reload();
    await id('family').selectOption('Anor');
    await id('file').setInputFiles({
      name: 'Previous.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(prior)),
    });
    await page.waitForFunction(() => document.getElementById('family').value === 'NavJovid');
    const renamed = JSON.parse(await readFile(await download(id('save')), 'utf8'));
    assert.equal(renamed.family, 'NavJovid');
    assert.equal(renamed.letter, 'a');
    assert.deepEqual(renamed.edits.NavJovid, current);
    assert(!Object.hasOwn(renamed.edits, previous));
  }
  // A saved project from the two-family version has no Davr or NavJovid entry.
  const legacy = JSON.parse(await readFile(project, 'utf8'));
  delete legacy.edits.Davr;
  delete legacy.edits.NavJovid;
  await page.reload();
  await id('file').setInputFiles({
    name: 'Legacy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(legacy)),
  });
  await page.waitForFunction(() => document.getElementById('selectedLetter').textContent === 'ӯ');
  const upgraded = JSON.parse(await readFile(await download(id('save')), 'utf8'));
  assert.deepEqual(upgraded.edits, { ...legacy.edits, Davr: {}, NavJovid: {} });
  for (const width of [1440, 960, 620, 390, 320]) {
    await page.setViewportSize({ width, height: 660 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (width <= 620) {
      assert(!(await id('layoutTools').isVisible()));
      await toggle('focusMode');
      assert(!(await id('proof').isVisible()));
      assert(await id('canvas').isVisible());
      await toggle('focusMode');
      assert(await id('proof').isVisible());
      await toggle('toggleProof');
      assert(!(await id('words').isVisible()));
      await toggle('toggleProof');
      assert(await id('words').isVisible());
      const saveBox = await id('save').boundingBox(),
        exportBox = await id('export').boundingBox();
      assert(Math.abs(saveBox.y - exportBox.y) < 2, 'Mobile header stays in one row');
      await page.locator('button[data-panel=library]').click();
      await page.locator('[data-char="Қ"]').click();
      assert(await id('canvas').isVisible());
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    'Panning, selection, layout, focus mode, offline snapping, curve bending, accent alignment, exports, undo, project restore and responsive layouts passed.',
  );
} finally {
  await browser.close();
}
