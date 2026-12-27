import { test, expect } from '@playwright/test';
import { completeCitizenLogin } from '../helpers/citizen-auth.js';
import { completeMinistryLogin } from '../helpers/ministry-auth.js';

async function expectPageFits(page) {
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

async function expectLayerFits(page, layer) {
  await expect(layer).toBeVisible();
  // Drawers and dialogs enter with a short transition. Poll their settled
  // position so the assertion measures the usable layer, not an animation
  // frame while it is still sliding in from outside the viewport.
  await expect.poll(async () => layer.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.left >= -1 && rect.top >= -1
      && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1;
  })).toBe(true);
  const bounds = await layer.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
    };
  });
  expect(bounds.left).toBeGreaterThanOrEqual(-1);
  expect(bounds.top).toBeGreaterThanOrEqual(-1);
  expect(bounds.right).toBeLessThanOrEqual(bounds.viewportWidth + 1);
  expect(bounds.bottom).toBeLessThanOrEqual(bounds.viewportHeight + 1);
}

test('launcher splits one content column: intro left, destination stack right', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/?present=1&theme=dark&lang=tg');

  const layout = await page.evaluate(() => {
    const intro = document.querySelector('.launch-intro').getBoundingClientRect();
    const list = document.querySelector('.platform-list').getBoundingClientRect();
    const cards = [...document.querySelectorAll('.platform-card')].map((element) => element.getBoundingClientRect());
    const chrome = document.querySelector('.launch-chrome').getBoundingClientRect();
    const langGlyph = document.querySelector('#langToggle svg').getBoundingClientRect();
    const h1 = document.querySelector('h1');
    const logo = document.querySelector('.brand-lockup').getBoundingClientRect();
    const title = h1.getBoundingClientRect();
    return {
      introLeft: intro.left,
      introRight: intro.right,
      listLeft: list.left,
      introMidY: intro.top + intro.height / 2,
      listMidY: list.top + list.height / 2,
      cardXs: cards.map((card) => Math.round(card.left)),
      cardWidths: cards.map((card) => Math.round(card.width)),
      chromeBottom: innerHeight - chrome.bottom,
      chromeGlyphLeft: langGlyph.left,
      titleLeft: title.left,
      listRight: list.right,
      stageMidY: (intro.top + intro.height / 2 + list.top + list.height / 2) / 2,
      logoAboveTitle: logo.bottom <= title.top + 1,
      headerCount: document.querySelectorAll('.launch-header').length,
      titleSize: Number.parseFloat(getComputedStyle(h1).fontSize),
      titleHeight: title.height,
      overflowX: document.documentElement.scrollWidth - innerWidth,
    };
  });

  expect(layout.headerCount).toBe(0);
  expect(layout.logoAboveTitle).toBe(true);
  expect(layout.listLeft).toBeGreaterThan(layout.introRight);
  expect(new Set(layout.cardXs).size).toBe(1);
  expect(new Set(layout.cardWidths).size).toBe(1);
  expect(Math.abs(layout.introMidY - layout.listMidY)).toBeLessThan(48);
  // The stage centers on the viewport, not on what the bottom chrome leaves.
  expect(Math.abs(layout.stageMidY - 500)).toBeLessThan(8);
  // Destinations end on the content edge; preferences start on the other one.
  expect(layout.listRight).toBeGreaterThan(layout.titleLeft + 800);
  expect(Math.abs(layout.chromeGlyphLeft - layout.titleLeft)).toBeLessThanOrEqual(1);
  expect(layout.chromeBottom).toBeLessThan(80);
  // Figma --fs-36, presented at --launch-scale (.85), on one line.
  expect(layout.titleSize).toBeCloseTo(30.6, 1);
  expect(layout.titleHeight).toBeLessThan(45);
  expect(layout.overflowX).toBeLessThanOrEqual(1);
});

test('launcher stacks below 960px and never overflows across viewports', async ({ page }) => {
  const viewports = [
    [360, 800],
    [620, 800],
    [768, 1024],
    [960, 700],
    [1280, 720],
    [1440, 700],
    [1920, 1080],
  ];
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await page.goto('/?present=1&theme=light&lang=tg');
    const layout = await page.evaluate(() => {
      const intro = document.querySelector('.launch-intro').getBoundingClientRect();
      const list = document.querySelector('.platform-list').getBoundingClientRect();
      const cards = [...document.querySelectorAll('.platform-card')].map((element) => element.getBoundingClientRect());
      return {
        stacked: list.top >= intro.bottom - 1,
        sideBySide: list.left >= intro.right - 1,
        cardColumns: new Set(cards.map((card) => Math.round(card.left))).size,
        overflowX: document.documentElement.scrollWidth - innerWidth,
      };
    });
    expect(layout.overflowX, `${width}x${height}`).toBeLessThanOrEqual(1);
    expect(layout.cardColumns, `${width}x${height}`).toBe(1);
    if (width <= 960) expect(layout.stacked, `${width}x${height}`).toBe(true);
    else expect(layout.sideBySide, `${width}x${height}`).toBe(true);
  }
});

test('Authentication gates follow the responsive Figma composition across platforms', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1024 });

  for (const platform of ['ministry', 'tson']) {
    await page.goto(`/${platform}/?lang=ru&theme=light`);
    await expect(page.locator('.login__inner')).toBeVisible();
    await expect(page.locator('.login__heading h1')).toHaveText('Вход в сессию');
    await expect(page.locator('.login__subtitle')).toHaveCount(0);
    await expect(page.locator('.login__legend')).toHaveText('Сессия действует только на этом рабочем месте');

    const gate = await page.evaluate(() => {
      const form = document.querySelector('.login__form--credentials');
      const card = document.querySelector('.login__card');
      const input = document.querySelector('.login__card .field__input');
      const button = document.querySelector('.login__card .btn--l');
      const label = document.querySelector('label[for="l-pass"]');
      const brand = document.querySelector('.login__brand').getBoundingClientRect();
      const wordmark = document.querySelector('.login__brand b');
      const wordmarkStyle = getComputedStyle(wordmark);
      const footer = document.querySelector('.login__legend').getBoundingClientRect();
      const canvas = document.querySelector('.login').getBoundingClientRect();
      const innerStyle = getComputedStyle(document.querySelector('.login__inner'));
      const innerMatrix = new DOMMatrixReadOnly(innerStyle.transform);
      return {
        formWidth: form.getBoundingClientRect().width,
        inputWidth: input.getBoundingClientRect().width,
        buttonWidth: button.getBoundingClientRect().width,
        buttonRadius: Number.parseFloat(getComputedStyle(button).borderRadius),
        cardBackground: getComputedStyle(card).backgroundColor,
        cardBorder: getComputedStyle(card).borderTopWidth,
        cardRadius: Number.parseFloat(getComputedStyle(card).borderRadius),
        inputHeight: input.getBoundingClientRect().height,
        buttonHeight: button.getBoundingClientRect().height,
        inputRadius: Number.parseFloat(getComputedStyle(input).borderRadius),
        inputFontSize: Number.parseFloat(getComputedStyle(input).fontSize),
        titleFontSize: Number.parseFloat(getComputedStyle(document.querySelector('.login__heading h1')).fontSize),
        titleFontWeight: getComputedStyle(document.querySelector('.login__heading h1')).fontWeight,
        labelFontSize: Number.parseFloat(getComputedStyle(label).fontSize),
        labelTracking: Number.parseFloat(getComputedStyle(label).letterSpacing) || 0,
        inputPaddingStart: Number.parseFloat(getComputedStyle(input).paddingInlineStart),
        usernameLabelTransform: getComputedStyle(document.querySelector('label[for="l-user"]')).transform,
        passwordLabelTransform: getComputedStyle(label).transform,
        legendFontSize: Number.parseFloat(getComputedStyle(document.querySelector('.login__legend')).fontSize),
        brandLeft: brand.left,
        brandTop: brand.top,
        wordmarkTracking: Number.parseFloat(wordmarkStyle.letterSpacing),
        wordmarkFontSize: Number.parseFloat(wordmarkStyle.fontSize),
        footerBottom: innerHeight - footer.bottom,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        verticalOverflow: document.documentElement.scrollHeight - document.documentElement.clientHeight,
        canvasHeight: canvas.height,
        contentScale: Math.hypot(innerMatrix.a, innerMatrix.b),
      };
    });
    expect(gate.formWidth).toBeCloseTo(platform === 'tson' ? 390.4 : 320, 1);
    if (platform === 'tson') {
      expect(gate.buttonWidth).toBeCloseTo(gate.formWidth, 1);
      expect(gate.inputWidth).toBeCloseTo(gate.formWidth, 1);
      expect(gate.buttonRadius).toBe(gate.inputRadius);
    }
    expect(gate.cardBackground).toBe('rgba(0, 0, 0, 0)');
    expect(gate.cardBorder).toBe('0px');
    expect(gate.cardRadius).toBe(0);
    expect(gate.inputHeight).toBeCloseTo(56, 1);
    expect(gate.buttonHeight).toBeCloseTo(56, 1);
    expect(gate.inputRadius).toBeGreaterThanOrEqual(35);
    expect(gate.inputFontSize).toBe(20);
    expect(gate.titleFontSize).toBe(28);
    expect(gate.titleFontWeight).toBe('530');
    expect(gate.labelFontSize).toBe(18);
    expect(gate.labelTracking).toBe(0);
    expect(gate.inputPaddingStart).toBe(36);
    expect(gate.usernameLabelTransform).not.toBe(gate.passwordLabelTransform);
    expect(gate.legendFontSize).toBe(14);
    expect(gate.brandLeft).toBeCloseTo(23.04, 1);
    expect(gate.brandTop).toBeCloseTo(19.2, 1);
    expect(gate.wordmarkTracking).toBeCloseTo(-0.02 * gate.wordmarkFontSize, 2);
    expect(gate.footerBottom).toBeCloseTo(32, 1);
    expect(gate.overflow).toBeLessThanOrEqual(1);
    expect(gate.verticalOverflow).toBeLessThanOrEqual(1);
    expect(gate.canvasHeight).toBe(1024);
    expect(gate.contentScale).toBeCloseTo(.8, 3);

    if (platform === 'tson') {
      const chrome = await page.evaluate(() => {
        const prefs = document.querySelector('#topbar .topbar__controls > .btn');
        const switcher = document.querySelector('[data-shared-platform-switcher]');
        const probe = document.createElement('span');
        probe.style.color = 'var(--ink-2)';
        document.body.append(probe);
        const ink2 = getComputedStyle(probe).color;
        probe.remove();
        const prefsRect = prefs.getBoundingClientRect();
        const switcherRect = switcher.getBoundingClientRect();
        return {
          prefsColor: getComputedStyle(prefs).color,
          ink2,
          topbarWidth: document.querySelector('#topbar').getBoundingClientRect().width,
          prefsWidth: prefsRect.width,
          prefsTop: prefsRect.top,
          switcherTop: switcherRect.top,
          viewportHeight: innerHeight,
        };
      });
      expect(chrome.prefsColor).toBe(chrome.ink2);
      expect(chrome.topbarWidth).toBeCloseTo(chrome.prefsWidth, 1);
      expect(chrome.prefsTop).toBeCloseTo(gate.brandTop, 1);
      expect(chrome.switcherTop).toBeGreaterThan(chrome.viewportHeight / 2);
    }

    await page.locator('#l-pass').focus();
    await expect.poll(() => page.locator('label[for="l-pass"]').evaluate((label) => getComputedStyle(label).transform))
      .toBe(gate.usernameLabelTransform);
    await expect.poll(() => page.locator('label[for="l-pass"]').evaluate((label) => Number.parseFloat(getComputedStyle(label).fontSize)))
      .toBe(18);
    await expect.poll(() => page.locator('label[for="l-pass"]').evaluate((label) => {
      const style = getComputedStyle(label);
      const matrix = new DOMMatrixReadOnly(style.transform);
      return Number.parseFloat(style.fontSize) * Math.hypot(matrix.a, matrix.b);
    })).toBeCloseTo(14, 1);
    await expect.poll(() => page.locator('label[for="l-pass"]').evaluate((label) => getComputedStyle(label).fontWeight))
      .toBe('530');

    await page.locator('#l-pass').fill('demo');
    await page.locator('[data-act="login-next"]').click();
    await expect(page.locator('.otp__cell')).toHaveCount(6);
    const mfa = await page.evaluate(() => ({
      width: document.querySelector('.login__form--mfa').getBoundingClientRect().width,
      otpWidth: document.querySelector('.otp').getBoundingClientRect().width,
      cellHeight: document.querySelector('.otp__cell').getBoundingClientRect().height,
      actionWidth: document.querySelector('.login__actions').getBoundingClientRect().width,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    expect(mfa.width).toBeCloseTo(390.4, 1);
    expect(mfa.cellHeight).toBeCloseTo(76.8, 1);
    expect(mfa.actionWidth).toBeCloseTo(mfa.otpWidth, 1);
    expect(mfa.overflow).toBeLessThanOrEqual(1);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  for (const platform of ['ministry', 'tson']) {
    await page.goto(`/${platform}/?lang=tg&theme=light`);
    await expect(page.locator('.login__inner')).toBeVisible();
    await expectPageFits(page);
    await expect(page.locator('.login__form--credentials')).toHaveCSS('width', '400px');
    const mobileGate = await page.evaluate(() => ({
      formWidth: document.querySelector('.login__form--credentials').getBoundingClientRect().width,
      inputHeight: document.querySelector('.login__card .field__input').getBoundingClientRect().height,
      canvasHeight: document.querySelector('.login').getBoundingClientRect().height,
      verticalOverflow: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    }));
    expect(mobileGate.formWidth).toBeCloseTo(320, 1);
    expect(mobileGate.inputHeight).toBeCloseTo(48, 1);
    expect(mobileGate.canvasHeight).toBe(844);
    expect(mobileGate.verticalOverflow).toBeLessThanOrEqual(1);
  }

  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto('/tson/?lang=ru&theme=dark');
  await expect(page.locator('.login__inner')).toBeVisible();
  const dark = await page.evaluate(() => ({
    canvas: getComputedStyle(document.querySelector('.login')).backgroundColor,
    input: getComputedStyle(document.querySelector('.login__card .field__input')).backgroundColor,
  }));
  expect(dark.canvas).toBe(dark.input);

  await page.goto('/citizen/?lang=ru&theme=light');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#loginOverlay .modal')).toBeVisible();
  await expect(page.locator('#loginOverlay .s-locked__brand')).toBeVisible();
  await expect(page.locator('#loginOverlay .login-field--floating')).toBeVisible();
  /* the designed radius: Chrome scales every radius by --corner-k (§5 Corners) */
  expect(await page.locator('#loginOverlay .modal').evaluate((modal) => ((v) => `${Math.round(Number.parseFloat(v) / (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--corner-k')) || 1) * 100) / 100}px`)(getComputedStyle(modal).borderRadius))).toBe('32px');
  const citizenLogin = await page.evaluate(() => {
    const brand = document.querySelector('#loginOverlay .s-locked__brand');
    return {
      brandLeft: brand.getBoundingClientRect().left,
      headerBlurred: document.querySelector('header').classList.contains('is-blurred'),
    };
  });
  expect(citizenLogin.brandLeft).toBeLessThan(80);
  expect(citizenLogin.headerBlurred).toBe(true);
  await expect.poll(() => page.locator('#loginPhone').evaluate((element) => element.getBoundingClientRect().height)).toBeCloseTo(56, 1);
});

test('Citizen deep screens, profile panes, and dialogs fit a phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/citizen/?lang=tg&theme=light');

  await page.locator('#loginBtn').click();
  await expectLayerFits(page, page.locator('#loginOverlay .modal'));
  await completeCitizenLogin(page);

  for (const destination of ['category', 'journey', 'emergency', 'notifs']) {
    if (destination === 'category') await page.locator('.cat').first().click();
    else if (destination === 'emergency') await page.goto('/citizen/?lang=tg&theme=light#/emergency');
    else await page.locator(`[data-go="${destination}"]`).first().click();
    await expect(page.locator(`#scr-${destination}`)).toBeVisible();
    await expectPageFits(page);
    await page.locator(`#scr-${destination} [data-back]`).click();
  }

  await page.locator('#profileTrigger').click();
  await page.locator('#citizenProfilePop [data-go="profile"]').first().click();
  for (const pane of ['data', 'docs', 'apps', 'contact', 'family', 'sec', 'access']) {
    await page.locator(`[data-pane="${pane}"]`).click();
    await expect(page.locator(`#pane-${pane}`)).toBeVisible();
    await expectPageFits(page);
  }

  await page.locator('[data-pane="docs"]').click();
  await page.locator('[data-qr]').first().click();
  await expectLayerFits(page, page.locator('#qrOverlay .modal'));
});

test('Ministry operational views, popovers, and dialogs fit a phone viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ministry/?lang=ru&theme=light');
  await completeMinistryLogin(page);

  const queueGeometry = await page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const main = document.querySelector('.app__main').getBoundingClientRect();
    const queueRow = document.querySelector('.q-row').getBoundingClientRect();
    return { viewportWidth, mainWidth: main.width, mainRight: main.right, queueRowRight: queueRow.right };
  });
  expect(queueGeometry.mainWidth).toBeLessThanOrEqual(queueGeometry.viewportWidth + 1);
  expect(queueGeometry.mainRight).toBeLessThanOrEqual(queueGeometry.viewportWidth + 1);
  expect(queueGeometry.queueRowRight).toBeLessThanOrEqual(queueGeometry.viewportWidth + 1);

  /* «batch» is gone: bulk processing is a temporary mode revealed by the
     contextual batch bar when rows are selected, not a permanent destination
     (rule 45). */
  for (const view of ['queue', 'all', 'overdue', 'interop', 'reports', 'forms']) {
    if (view !== 'queue') {
      await page.locator('[data-act="nav-toggle"]').click();
      await page.locator(`.ekh-side__item[data-view="${view}"]`).click();
    }
    await expect(page.locator('.app__main')).not.toBeEmpty();
    await expectPageFits(page);
  }

  await page.locator('[data-act="form-create"]').click();
  await expect(page.locator('.form-builder-grid')).toBeVisible();
  await expectPageFits(page);
  await page.locator('[data-act="form-add-field"]').click();
  await expectPageFits(page);
  await page.locator('[data-act="form-add-field-type"][data-id="date"]').click();
  await page.locator('.mfb-preview-toggle').click();
  await expectLayerFits(page, page.locator('.mfb-preview.is-open'));
  await page.locator('.mfb-preview__close').click();

  await page.locator('[data-act="notif-open"]').click();
  await expectLayerFits(page, page.locator('.notif-pop'));
  await page.keyboard.press('Escape');
  await page.locator('[data-act="nav-toggle"]').click();
  await page.locator('.ekh-side__user[data-act="profile-open"]').click();
  await expectLayerFits(page, page.locator('#pop.ekh-profile-pop'));
  /* Escape closes the top layer only, so the drawer is still open underneath. */
  await page.keyboard.press('Escape');
  await page.locator('.ekh-side__item[data-view="queue"]').click();
  await page.locator('.q-row').first().click();
  await expectPageFits(page);
  const request = page.locator('[data-act="act-request"]');
  if (await request.count()) {
    await request.click();
    await expectLayerFits(page, page.locator('#overlay .modal'));
    await page.locator('[data-act="modal-cancel"]').click();
  }
  const decide = page.locator('[data-act="act-decide"]');
  if (await decide.count()) {
    await decide.click();
    await expectLayerFits(page, page.locator('#overlay .modal'));
  }
});

test('Ministry and Admin form builders keep their desktop editing columns usable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/ministry/?lang=ru&theme=light');
  await completeMinistryLogin(page);
  await page.locator('.ekh-side__item[data-view="forms"]').click();
  await page.locator('[data-act="form-create"]').click();

  const ministry = await page.evaluate(() => ({
    pipeline: document.querySelector('.mfb-pipeline').getBoundingClientRect().width,
    editor: document.querySelector('.mfb-editor__inner').getBoundingClientRect().width,
    preview: document.querySelector('.mfb-preview').getBoundingClientRect().width,
    input: Number.parseFloat(getComputedStyle(document.querySelector('.mfb-name-grid .input')).height),
    fieldLayout: getComputedStyle(document.querySelector('.mfb-field-item.is-open')).display,
    fieldWidth: document.querySelector('.mfb-field-item.is-open').getBoundingClientRect().width,
    fieldHeadWidth: document.querySelector('.mfb-field-item.is-open .mfb-field-head').getBoundingClientRect().width,
    fieldBodyWidth: document.querySelector('.mfb-field-item.is-open .mfb-field-body').getBoundingClientRect().width,
    tipCount: document.querySelectorAll('.mfb-tip').length,
    requiredCopyCount: [...document.querySelectorAll('.mfb-field-title > span')].filter((node) => /обязательно/i.test(node.textContent)).length,
    requiredMarkCount: document.querySelectorAll('.mfb-required-mark').length,
    requiredMarkDisplay: getComputedStyle(document.querySelector('.mfb-required-mark')).display,
    fieldLabelFont: Number.parseFloat(getComputedStyle(document.querySelector('.mfb-name-grid .field__label')).fontSize),
    phoneRatio: document.querySelector('.pv-phone').getBoundingClientRect().height / document.querySelector('.pv-phone').getBoundingClientRect().width,
    fakeStatusBars: document.querySelectorAll('.mfb-phone__status').length,
    phoneCaptionBelow: document.querySelector('.pv-caption').getBoundingClientRect().top > document.querySelector('.pv-phone').getBoundingClientRect().top,
    previewAudienceRows: new Set([...document.querySelectorAll('.mfb-preview-audiences .form-audience')].map((node) => Math.round(node.getBoundingClientRect().top))).size,
    previewAudienceOrder: [...document.querySelectorAll('.mfb-preview-audiences .form-audience')].map((node) => ['person', 'business', 'guest'].find((id) => node.classList.contains(`form-audience--${id}`))),
    previewTitleFont: Number.parseFloat(getComputedStyle(document.querySelector('.mfb-preview-body h2')).fontSize),
    previewIntroFont: Number.parseFloat(getComputedStyle(document.querySelector('.mfb-preview-body > p')).fontSize),
    previewLabelFont: Number.parseFloat(getComputedStyle(document.querySelector('.mfb-preview-body .field__label')).fontSize),
    previewInputFont: Number.parseFloat(getComputedStyle(document.querySelector('.mfb-preview-body .input')).fontSize),
    editorHeadGap: document.querySelector('.mfb-name-grid').getBoundingClientRect().top - document.querySelector('.mfb-editor__head').getBoundingClientRect().bottom,
    nameFieldGap: document.querySelector('.mfb-field-list').getBoundingClientRect().top - document.querySelector('.mfb-name-grid').getBoundingClientRect().bottom,
    requiredCenterDelta: Math.abs(
      document.querySelector('.mfb-required .check__input').getBoundingClientRect().top + document.querySelector('.mfb-required .check__input').getBoundingClientRect().height / 2
      - document.querySelector('.mfb-required > span').getBoundingClientRect().top - document.querySelector('.mfb-required > span').getBoundingClientRect().height / 2
    ),
  }));

  await page.setViewportSize({ width: 912, height: 690 });
  const medium = await page.evaluate(() => {
    const title = document.querySelector('.mfb-title h1');
    const previewToggle = document.querySelector('.mfb-preview-toggle').getBoundingClientRect();
    const titleRect = title.getBoundingClientRect();
    return {
      titleClipped: title.scrollWidth > title.clientWidth + 1,
      titleBottom: titleRect.bottom,
      controlsTop: previewToggle.top,
    };
  });
  await expectPageFits(page);
  await page.setViewportSize({ width: 1440, height: 1000 });

  await page.locator('[data-act="form-back"]').click();
  await page.locator('[data-act="form-open-static"][data-id="apostille"]').click();
  const published = await page.evaluate(() => ({
    fieldEditorCount: document.querySelectorAll('.mfb-field-body').length,
    fieldButtonCount: document.querySelectorAll('button.mfb-field-open').length,
    readonlyNotice: document.querySelector('.form-lock-note')?.textContent.trim(),
  }));

  await page.goto('/admin/builder.html?lang=ru&theme=light');
  const editor = page.locator('[data-form-workspace] main');
  await expect(editor).toBeVisible();
  expect((await editor.boundingBox()).width).toBeLessThanOrEqual(768);
  expect(ministry.pipeline).toBeGreaterThan(200);
  expect(ministry.preview).toBeGreaterThan(300);
  expect(ministry.editor).toBeLessThanOrEqual(681);
  expect(ministry.input).toBe(52);
  expect(ministry.fieldLayout).toBe('block');
  expect(ministry.fieldHeadWidth).toBeCloseTo(ministry.fieldWidth, 0);
  expect(ministry.fieldBodyWidth).toBeCloseTo(ministry.fieldWidth, 0);
  expect(ministry.tipCount).toBe(0);
  expect(ministry.requiredCopyCount).toBe(0);
  expect(ministry.requiredMarkCount).toBeGreaterThan(0);
  expect(ministry.requiredMarkDisplay).toBe('inline');
  expect(ministry.fieldLabelFont).toBe(13); // Shared field-label role (§4).
  expect(ministry.phoneRatio).toBeGreaterThanOrEqual(2);
  /* §6 device previews: the shared .pv-phone, no fake OS status content, and
     the caption below the device. */
  expect(ministry.fakeStatusBars).toBe(0);
  expect(ministry.phoneCaptionBelow).toBe(true);
  expect(ministry.previewAudienceRows).toBe(1);
  expect(ministry.previewAudienceOrder).toEqual([...ministry.previewAudienceOrder].sort((a, b) => ['person', 'business', 'guest'].indexOf(a) - ['person', 'business', 'guest'].indexOf(b)));
  expect(ministry.previewTitleFont).toBeGreaterThan(ministry.previewIntroFont);
  expect(ministry.previewIntroFont).toBeGreaterThan(ministry.previewLabelFont);
  expect(ministry.previewInputFont).toBeLessThan(ministry.previewTitleFont);
  expect(ministry.editorHeadGap).toBeGreaterThanOrEqual(24);
  expect(ministry.nameFieldGap).toBeGreaterThanOrEqual(24);
  expect(ministry.requiredCenterDelta).toBeLessThanOrEqual(1);
  expect(medium.titleClipped).toBe(false);
  expect(medium.controlsTop).toBeGreaterThanOrEqual(medium.titleBottom);
  expect(published.fieldEditorCount).toBe(0);
  expect(published.fieldButtonCount).toBe(0);
  expect(published.readonlyNotice).toContain('Просмотр опубликованной версии');
});

test('Admin form editing keeps palette and properties alongside the independently scrolling canvas', async ({ page }) => {
  await page.setViewportSize({width:1440,height:800});
  await page.goto('/admin/forms/builder?new=1');
  const panels = page.locator('[data-form-workspace] aside');
  await expect(panels).toHaveCount(2);
  const [left, right] = await panels.evaluateAll(es => es.map(e => e.getBoundingClientRect()));
  const center = await page.locator('main').boundingBox();
  expect(left.right).toBeLessThanOrEqual(center.x);
  expect(right.left).toBeGreaterThanOrEqual(center.x + center.width);
  expect(right.bottom).toBeLessThanOrEqual(800);
  await expect(page.locator('main')).toHaveCSS('overflow-y','auto');
});

test('Service sections highlight only the current section and stay in place', async ({ page }) => {
  await page.setViewportSize({ width:1440, height:900 });
  await page.goto('/admin/builder.html?lang=ru');
  const tabs = page.getByRole('radiogroup', {name:'Разделы услуги'});
  await expect(tabs.getByRole('radio')).toHaveCount(5);
  const before = await tabs.boundingBox();
  for (const name of ['Сведения','Оплата','Обработка','Результат','Заявление']) {
    await tabs.getByRole('radio', {name}).click();
    await expect(tabs.locator('[aria-checked=true]')).toHaveText(name);
    expect((await tabs.boundingBox()).y).toBe(before.y);
  }
});

test('Admin selectable service sections use the redesign selected surface', async ({ page }) => {
  await page.goto('/admin/builder.html?lang=ru');
  const tabs = page.getByRole('radiogroup', {name:'Разделы услуги'});
  const style = (tab) => tab.evaluate(e => [getComputedStyle(e).backgroundColor, getComputedStyle(e).boxShadow]);
  const first = tabs.getByRole('radio').first();
  const last = tabs.getByRole('radio').last();
  const active = await style(first);
  expect(await style(last)).not.toEqual(active);
  await last.click();
  await expect.poll(() => style(last)).toEqual(active);
});

test('Admin preview centers the citizen view and hides the editor controls', async ({ page }) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/admin/forms/builder?new=1');
  const preview = page.getByRole('button',{name:'Предпросмотр'});
  await preview.click();
  await expect(preview).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-form-workspace]')).toHaveCount(0);
  const caption = page.getByText(/Так форму увидит гражданин/);
  const box = await caption.boundingBox();
  expect(box.x + box.width / 2).toBeCloseTo(720,0);
  await preview.click();
  await expect(page.locator('[data-form-workspace]')).toBeVisible();
});

test('Mobile preview actions and editor remain within the phone viewport', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/admin/forms/builder?new=1');
  const preview = page.getByRole('button',{name:'Предпросмотр'});
  await expect(preview).toBeInViewport();
  await preview.click();
  await expect(page.getByText(/Так форму увидит гражданин/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
});

test('Admin review keeps its tall context sidebar within the viewport', async ({ page }) => {
  await page.setViewportSize({width:1440,height:640});
  await page.goto('/admin/review.html?lang=ru');
  const context = page.locator('main aside');
  await expect(context).toBeVisible();
  await context.focus();
  await page.keyboard.press('End');
  await expect.poll(()=>context.evaluate(e=>e.scrollHeight-e.scrollTop-e.clientHeight)).toBeLessThan(2);
  await page.evaluate(()=>scrollTo(0,500));
  const box = await context.boundingBox();
  expect(box.y).toBeGreaterThanOrEqual(56);
  expect(box.y+box.height).toBeLessThanOrEqual(640);
});

test('Admin wizard, overview and incident dialog fit a phone viewport', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/admin/new-service.html?lang=ru');
  await page.getByRole('button',{name:'Продолжить'}).click();
  await expect(page.locator('h2').filter({hasText:'Какой процесс'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto('/admin/?lang=tg');
  await page.locator('[data-metric-status=down]').click();
  await page.locator('.dash-dialog [data-op=service]').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeInViewport();
  expect(await dialog.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
});

test('Service result settings expose the delivery choices and document template connection', async ({ page }) => {
  await page.goto('/admin/builder.html?lang=ru');
  await page.getByRole('radio',{name:'Результат'}).click();
  await expect(page.getByText('Шаблон документа',{exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Открыть шаблоны'})).toHaveAttribute('href','/admin/document-templates');
});

test('TSON catalogue drawer fits the workstation minimum', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/tson/?state=service&lang=ru&theme=light');
  await expectLayerFits(page, page.locator('.drawer'));
  await expect(page.locator('.s-drawer__cta')).toBeVisible();
});

test('TSON session catalog, citizen data, form, documents, and result remain readable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tson/?dev=1&lang=ru&theme=light');
  await page.locator('input[name="password"]').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  const otp = page.locator('.otp__cell');
  for (let index = 0; index < 6; index += 1) await otp.nth(index).fill(String(index + 1));
  await expect(page.locator('.s-window [data-action="call"]')).toBeVisible();
  const idleTools = page.locator('.s-idle__tools');
  await expect(idleTools).toBeVisible();
  await expect(idleTools).toHaveClass(/row/);
  const toolsLayout = await idleTools.evaluate((el) => {
    const buttons = [...el.querySelectorAll('.btn')];
    const a = buttons[0].getBoundingClientRect();
    const b = buttons[1].getBoundingClientRect();
    return {
      flexDirection: getComputedStyle(el).flexDirection,
      sameRow: Math.abs(a.top - b.top) < 2,
      sideBySide: b.left >= a.right,
      labelsFit: buttons.every((button) => button.scrollWidth <= button.clientWidth),
    };
  });
  expect(toolsLayout.flexDirection).toBe('row');
  expect(toolsLayout.sameRow).toBe(true);
  expect(toolsLayout.sideBySide).toBe(true);
  expect(toolsLayout.labelsFit).toBe(true);

  const recentList = page.locator('.s-idle__recent-list');
  await expect(recentList.locator('.status-icon')).toHaveCount(10);
  await expect(recentList.locator('.s-idle__recent-row:not(.s-idle__recent-row--empty)')).toHaveCount(10);
  await expect(recentList.locator('.s-idle__recent-row:visible')).toHaveCount(5);
  const recentLayout = await recentList.evaluate((el) => {
    const rows = [...el.querySelectorAll('.s-idle__recent-row')].map((row) => row.getBoundingClientRect()).filter((row) => row.width);
    const list = el.getBoundingClientRect();
    const kpis = document.querySelector('.s-idle__kpis').getBoundingClientRect();
    const panel = el.closest('.s-idle__recent').getBoundingClientRect();
    return {
      columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
      // One row on a low window: every number stands whole inside its column.
      oneRow: rows.every((row) => Math.abs(row.top - rows[0].top) < 1),
      fillsWidth: Math.abs(rows[0].left - list.left) < 2 && Math.abs(rows.at(-1).right - list.right) < 2,
      numbersFit: [...el.querySelectorAll('.s-idle__recent-row')].every((row) => row.scrollWidth <= row.clientWidth),
      belowKpis: panel.top >= kpis.bottom,
      sameWidthAsKpis: Math.abs(kpis.width - panel.width) < 2,
      markFill: getComputedStyle(el.querySelector('.status-icon')).backgroundColor,
    };
  });
  expect(recentLayout).toEqual({
    columns: 5, oneRow: true, fillsWidth: true, numbersFit: true, belowKpis: true, sameWidthAsKpis: true,
    markFill: expect.stringMatching(/^(transparent|rgba?\(0,\s*0,\s*0,\s*0\))$/),
  });

  const kpiCentered = await page.locator('.s-idle__kpis .kpi').first().evaluate((el) => {
    const value = el.querySelector('.kpi__value')?.getBoundingClientRect();
    const label = el.querySelector('.kpi__label')?.getBoundingClientRect();
    const card = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (!value || !label) return { ok: false };
    const innerTop = card.top + parseFloat(cs.paddingTop);
    const innerBottom = card.bottom - parseFloat(cs.paddingBottom);
    const contentMid = (value.top + label.bottom) / 2;
    const innerMid = (innerTop + innerBottom) / 2;
    return {
      justify: cs.justifyContent,
      valueFirst: value.top < label.top,
      centered: Math.abs(contentMid - innerMid) < 2,
    };
  });
  expect(kpiCentered.justify).toBe('center');
  expect(kpiCentered.valueFirst).toBe(true);
  expect(kpiCentered.centered).toBe(true);

  // A027 is a family certificate: its service needs access beyond the base set.
  await page.locator('.s-queue [role="option"]', { hasText: 'A027' }).click();
  await page.locator('[data-action=call]').click();
  await page.locator('[data-action=start]').click();
  await expect(page.locator('.topbar__no')).toHaveText('Талон A027');
  await page.keyboard.press('`');
  const demo = page.locator('.demo');
  await expect(demo).toBeVisible();
  await demo.getByRole('button', { name: 'Идентифицирован (push)', exact: true }).click();
  await demo.getByRole('button', { name: 'Подтвердить согласие', exact: true }).click();
  await expect(page.locator('.s-service')).toBeVisible();
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await expectPageFits(page);

  await page.locator('.topbar__visit--open').click();
  await expectLayerFits(page, page.locator('.citizen'));
  await page.locator('.citizen .btn').click();
  await expect(page.locator('.s-data')).toBeVisible();
  await expectPageFits(page);
  await page.locator('.s-data__head .btn').click();
  await expect(page.locator('.s-service')).toBeVisible();

  // The ticket's service is the only one offered; the missing access is asked first.
  await page.locator('.s-service .btn--primary').click();
  await expectLayerFits(page, page.locator('.ekh-dialog'));
  await page.locator('.s-scope__foot .btn--primary').click();
  await page.keyboard.press('`');
  await expect(demo).toBeVisible();
  // This panel stands in for the citizen's external phone. Invoke its event
  // directly: a forced pointer click would correctly hit the operator-facing
  // backdrop instead of the simulated phone behind it.
  await demo.getByRole('button', { name: /Выдать «Семья»/ }).evaluate((button) => button.click());
  await expect(page.locator('.s-scope')).toHaveCount(0);
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await expect(page.locator('.s-form')).toBeVisible();
  await expect(page.locator('.s-form [name="full"]')).not.toHaveValue('');
  await expect(page.locator('.s-form [name="phone"]')).not.toHaveValue('');
  await expectPageFits(page);

  await page.locator('.s-form__foot .btn--primary').click();
  await expect(page.locator('.s-docs')).toBeVisible();
  await expectPageFits(page);
  await page.locator('.s-docs__foot .btn--primary').click();
  const confirmation = page.locator('.ekh-dialog-backdrop .ekh-dialog');
  await expectLayerFits(page, confirmation);
  await confirmation.locator('.check__input').check();
  await confirmation.locator('.modal__foot .btn--primary').click();
  await expect(page.locator('.s-result')).toBeVisible();
  await expectPageFits(page);
});

/* Every document shape keeps its distance on the scanner glass (2026-12-28: a
   passport once filled the glass and touched its own thumbnails), and the
   tilted outline of the glass is never cut by the frame. */
test('ЦОН documents of every shape stand clear of the glass edges and thumbnails', async ({ page }) => {
  const boxes = () => page.evaluate(() => {
    const box = s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    return { glass: box('.s-docs .scanner'), page: box('.s-docs .scanner__page'), plate: box('.s-docs .scanner__plate'), thumb: box('.s-docs__rail .thumb') };
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const size of [{ width: 1280, height: 720 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    for (const state of ['docs-scanned', 'docs-passport', 'docs-photo', 'docs-empty', 'docs-passport:0']) {
      const [id, item] = state.split(':');
      await page.goto(`/tson/?state=${id}`);
      await expect(page.locator('html')).toHaveAttribute('data-state', 'ready');
      if (item) {
        // The same passport before the scan: it lies tilted, with the outline.
        await page.locator('.s-docs .btn--danger').click();
        await page.locator('.ekh-dialog .btn--danger').click();
        await page.locator('.s-docs .btn--danger').click();
        await page.locator('.ekh-dialog .btn--danger').click();
        await expect(page.locator('.s-docs .scanner')).toHaveAttribute('data-state', 'empty');
      }
      const at = `${state} at ${size.width}`;
      const { glass, page: sheet, plate, thumb } = await boxes();
      for (const gap of [sheet.l - glass.l, glass.r - sheet.r, sheet.t - glass.t, glass.b - sheet.b]) expect(gap, at).toBeGreaterThanOrEqual(24);
      if (thumb) expect(sheet.l - thumb.r, `${at}: thumbnails`).toBeGreaterThanOrEqual(24);
      else for (const gap of [plate.l - glass.l, glass.r - plate.r, plate.t - glass.t, glass.b - plate.b]) expect(gap, `${at}: outline`).toBeGreaterThanOrEqual(16);
    }
  }
});

test('ЦОН toasts leave the header free', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [state, control] of [['docs-photo', '.topbar__finish'], ['shift', '.s-idle__register'], ['shift', '.s-idle__tools'], ['center', '.dashboard-controls']]) {
    await page.goto(`/tson/?state=${state}`);
    await expect(page.locator('html')).toHaveAttribute('data-state', 'ready');
    const clash = await page.evaluate((sel) => {
      const region = document.getElementById('toasts');
      const el = document.createElement('div');
      el.className = 'ekh-toast'; el.style.minHeight = '64px'; el.style.transition = 'none'; el.textContent = 'Приём A028 завершён';
      region.append(el);
      const a = el.getBoundingClientRect(), b = document.querySelector(sel).getBoundingClientRect();
      const bar = document.getElementById('topbar').getBoundingClientRect();
      el.remove();
      return { header: a.top < bar.bottom, control: a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom };
    }, control);
    expect(clash, state).toEqual({ header: false, control: false });
  }
});
