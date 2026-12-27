import { test, expect } from '@playwright/test';
import { completeCitizenLogin } from '../helpers/citizen-auth.js';
import { completeMinistryLogin } from '../helpers/ministry-auth.js';
import { startReception } from '../helpers/tson-queue.js';

async function expectSameActionHeight(page, selector, count=2) {
  const group = page.locator(selector);
  const buttons = group.locator('.btn:visible');
  await expect(buttons).toHaveCount(count);
  const before = await buttons.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
  expect(Math.max(...before)-Math.min(...before)).toBeLessThanOrEqual(1);
  await buttons.last().hover();
  const hovered = await buttons.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
  expect(Math.max(...hovered)-Math.min(...hovered)).toBeLessThanOrEqual(1);
}

test('Citizen category, profile, wallet, QR and logout flow', async ({ page }) => {
  await page.goto('/citizen/?lang=tg&theme=light');
  await page.locator('.cat').first().click();
  await expect(page.locator('#scr-category')).toBeVisible();
  await page.locator('#scr-category [data-back]').click();

  await page.locator('#loginBtn').click();
  await completeCitizenLogin(page);
  await expect(page.locator('html')).toHaveAttribute('data-auth', 'in');

  await page.locator('[data-go="journey"]:visible').first().click();
  await expect(page.locator('#scr-journey')).toBeVisible();
  await page.locator('#childName').fill('Сомон');
  await page.locator('#toStep2').click();
  await expectSameActionHeight(page, '#jstep-2 .j-acts');
  await page.locator('#scr-journey [data-back]').click();

  await page.locator('#profileTrigger').click();
  await page.locator('#citizenProfilePop [data-go="profile"]').first().click();
  await expect(page.locator('#scr-profile')).toBeVisible();
  await expect(page.locator('.prof-head .eyebrow')).toHaveCount(0);
  await expect(page.locator('.prof-verified')).toHaveAttribute('aria-label', 'Ҳисоби тасдиқшуда');
  await expect(page.locator('.prof-verified__shield')).toHaveCount(1);
  await expect(page.locator('.prof-verified__check')).toHaveCount(1);
  await page.locator('.prof-verified').hover();
  await expect(page.locator('.prof-verified__tooltip')).toBeVisible();
  await page.locator('[data-pane="docs"]').click();
  await page.locator('[data-qr]').first().click();
  await expect(page.locator('#qrOverlay')).toHaveClass(/is-open/);
  await page.locator('#qrClose').click();
  await page.locator('#logoutBtn').click();
  await expect(page.locator('html')).toHaveAttribute('data-auth', 'out');
});

test('Citizen guest appointment, cabinet categories, child validation and biometric demo work', async ({ page }) => {
  await page.goto('/citizen/?lang=ru&theme=light');
  await page.locator('.dd.acct .dd-btn').click();
  await page.locator('[data-acct="guest"]').click();
  await expect(page.locator('#guestStrip')).toBeVisible();
  await expect(page.locator('.cat')).toHaveCount(4);
  await page.locator('#guestAvatar').click();
  await expect(page.locator('#loginOverlay #loginSub')).toContainText('личный кабинет');
  await page.locator('#loginCancel').click();
  await page.locator('.cat').first().click();
  // the popular card opens the same appointment; take the catalogue row
  await page.locator('#cpList [data-go="guestService"]').click();
  await page.locator('#guestCenter').selectOption('sino');
  await page.locator('#guestDate').fill('2026-08-12');
  await page.locator('#guestEmail').fill('guest@example.tj');
  await page.locator('#guestConsent').check();
  await page.locator('#guestSubmit').click();
  await expect(page.locator('#guestSuccessId')).toHaveText('GST-2026-0042');
  await expect(page.locator('#guestSuccessTitle')).toContainText('Демо-заявка');

  await page.locator('#guestSuccessLogin').click();
  await completeCitizenLogin(page);
  await page.locator('#profileTrigger').click();
  await page.locator('#citizenProfilePop [data-go="profile"]').first().click();
  await page.locator('[data-pane="apps"]').click();
  // the pane opens straight on the list: no category hub in between
  await expect(page.locator('.application-category')).toHaveCount(0);
  await expect(page.locator('.application-row')).toHaveCount(16);
  await expect(page.locator('#applicationsRoot .app-kpi')).toHaveCount(4);
  await expect(page.locator('#applicationsRoot .app-kpi strong')).toHaveText(['16', '5', '2', '5']);
  await expect(page.locator('.application-row .tile')).toHaveCount(0);
  await page.locator('[data-app-status="action"]').click();
  await expect(page).toHaveURL(/status=action/);
  await expect(page.locator('.application-row')).toHaveCount(2);
  await page.locator('.application-row').first().click();
  await expect(page.locator('.application-detail')).toBeVisible();
  await expect(page).toHaveURL(/#\/profile\/apps\/TJ-/);
  await page.goBack();
  await expect(page.locator('.application-row')).toHaveCount(2);
  await expect(page.locator('.app-kpi[data-app-status="action"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-app-status="all"]').click();

  await page.locator('[data-pane="family"]').click();
  await page.locator('[data-child-action="add"]').first().click();
  await page.locator('#familyName').fill('Взрослый пользователь');
  await page.locator('#familyDob').fill('1990-01-01');
  await page.locator('#familyDocument').fill('DEMO-12345');
  await page.locator('#familyRelation').selectOption('parent');
  await page.locator('#childSave').click();
  await expect(page.locator('#childError')).toBeVisible();
  await page.locator('#familyDob').fill('2015-01-01');
  await page.locator('#childSave').click();
  await expect(page.locator('#childrenRoot .pr')).toHaveCount(2);

  await page.locator('[data-pane="sec"]').click();
  await expect(page.locator('#twoFactorToggle')).toBeChecked();
  await expect(page.locator('#twoFactorStatus')).toHaveText('Включено');
  await page.locator('#twoFactorToggle').click();
  await page.locator('#twoFactorConfirm').click();
  await expect(page.locator('#twoFactorToggle')).not.toBeChecked();
  await expect(page.locator('#twoFactorStatus')).toHaveText('Выключено');
  await page.locator('#twoFactorToggle').check();
  await page.locator('#biometricSetup').click();
  const modalBox = await page.locator('#biometricOverlay .biometric-modal').boundingBox();
  const scanBox = await page.locator('#biometricOverlay .facescan').boundingBox();
  expect(modalBox).not.toBeNull();
  expect(scanBox).not.toBeNull();
  expect(Math.abs((modalBox.x + modalBox.width / 2) - (scanBox.x + scanBox.width / 2))).toBeLessThanOrEqual(1);
  await expect(page.locator('#biometricStart')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#biometricOverlay')).not.toHaveClass(/open|is-open/);
  await expect(page.locator('#biometricSetup')).toBeFocused();
  await page.locator('#biometricSetup').click();
  await page.locator('#biometricFail').click();
  await expect(page.locator('#biometricScan')).toHaveClass(/facescan--error/);
  await page.locator('#biometricStart').click();
  await expect(page.locator('#biometricScan')).toHaveClass(/facescan--success/, { timeout: 3000 });
  await expect(page.locator('#biometricDemoBadge')).toContainText(/камера/i);
});

test('Authentication never pre-fills a password or verification code', async ({ page }) => {
  await page.goto('/citizen/?lang=tg&theme=light');
  await page.locator('#loginBtn').click();
  await expect(page.locator('#loginPhone')).toHaveValue('');
  await page.locator('#loginPhone').fill('+992 90 000 00 00');
  await page.locator('#loginGo').click();
  const citizenOtp = page.locator('#loginOverlay .otp__cell');
  await expect(citizenOtp).toHaveCount(6);
  for (const cell of await citizenOtp.all()) await expect(cell).toHaveValue('');

  await page.goto('/ministry/?lang=ru&theme=light');
  await expect(page.locator('#l-user')).not.toHaveValue('');
  await expect(page.locator('#l-pass')).toHaveValue('');
  await page.locator('#l-pass').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  for (const cell of await page.locator('.otp__cell').all()) await expect(cell).toHaveValue('');

  await page.goto('/tson/?lang=ru&theme=light');
  await expect(page.locator('input[name="username"]')).not.toHaveValue('');
  await expect(page.locator('input[name="password"]')).toHaveValue('');
  await page.locator('input[name="password"]').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  for (const cell of await page.locator('.otp__cell').all()) await expect(cell).toHaveValue('');
});

test('TSON login settings menu toggles closed and has no globe on the language row', async ({ page }) => {
  await page.goto('/tson/?lang=ru&theme=light');
  const prefs = page.getByRole('button', { name: 'Настройки' });
  await prefs.click();
  await expect(prefs).toHaveAttribute('aria-expanded', 'true');
  const menu = page.locator('#layers .popover.menu:not(.menu--flyout):not([inert])');
  await expect(menu).toBeVisible();
  const langRow = menu.locator('.menu__item.menu__row');
  await expect(langRow).toContainText('Язык');
  await expect(langRow.locator('.menu__value')).toHaveText('Русский');
  await expect(langRow.locator('use[href$="#i-globe"]')).toHaveCount(0);
  await expect(langRow.locator('use[href$="#i-chev-r"]')).toHaveCount(1);

  await prefs.click();
  await expect(prefs).toHaveAttribute('aria-expanded', 'false');

  await prefs.click();
  await page.locator('.login__heading h1').click();
  await expect(prefs).toHaveAttribute('aria-expanded', 'false');

  await prefs.click();
  await page.keyboard.press('Escape');
  await expect(prefs).toHaveAttribute('aria-expanded', 'false');

  await prefs.click();
  await langRow.click();
  await expect(langRow).toHaveAttribute('aria-expanded', 'true');
  await langRow.click();
  await expect(langRow).toHaveAttribute('aria-expanded', 'false');
});

test('Ministry MFA, queue, detail tabs and decision dialogs flow', async ({ page }) => {
  await page.goto('/ministry/?lang=ru&theme=light');
  const legendGeometry = await page.locator('.login__legend').evaluate((legend) => {
    const text = legend.querySelector('span').getBoundingClientRect();
    return {
      display: getComputedStyle(legend).display,
      textAlign: getComputedStyle(legend).textAlign,
      iconCount: legend.querySelectorAll('.icon').length,
      textWidth: text.width,
    };
  });
  expect(legendGeometry.display).toBe('flex');
  expect(legendGeometry.textAlign).toBe('center');
  expect(legendGeometry.iconCount).toBe(0);
  expect(legendGeometry.textWidth).toBeGreaterThan(0);
  await expect(page.locator('#l-pass')).toHaveValue('');
  await page.locator('#l-pass').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  await expectSameActionHeight(page, '.login__actions');
  await expect(page.locator('#l-otp')).toBeVisible();
  await expect(page.locator('#login-error')).toBeHidden();
  await expect(page.locator('.otp__cell')).toHaveCount(6);
  const ministryOtp = page.locator('.otp__cell');
  for (let index = 0; index < 6; index += 1) await ministryOtp.nth(index).fill(String(index + 1));
  await expect(page.locator('#app')).toBeVisible();
  const profileRow = await page.locator('.ekh-side__user').evaluate((row) => {
    const avatar = row.querySelector('.ekh-side__avatar').getBoundingClientRect();
    const name = row.querySelector('b').getBoundingClientRect();
    return {
      display: getComputedStyle(row).display,
      direction: getComputedStyle(row).flexDirection,
      avatarRight: avatar.right,
      nameLeft: name.left,
      verticallyOverlapping: avatar.top < name.bottom && avatar.bottom > name.top,
    };
  });
  expect(profileRow.display).toBe('flex');
  expect(profileRow.direction).toBe('row');
  expect(profileRow.avatarRight).toBeLessThanOrEqual(profileRow.nameLeft);
  expect(profileRow.verticallyOverlapping).toBe(true);
  const ministryTypeScale = await page.evaluate(() => {
    const size = (selector) => Number.parseFloat(getComputedStyle(document.querySelector(selector)).fontSize);
    const spacing = (selector) => Number.parseFloat(getComputedStyle(document.querySelector(selector)).letterSpacing) || 0;
    return {
      name: size('.ekh-side__identity b'),
      division: size('.ekh-side__identity span'),
      title: size('.view__titles .h2'),
      nameSpacing: spacing('.ekh-side__identity b'),
      divisionSpacing: spacing('.ekh-side__identity span'),
      titleSpacing: spacing('.view__titles .h2'),
    };
  });
  expect(ministryTypeScale.division).toBeLessThan(ministryTypeScale.name);
  expect(ministryTypeScale.name - ministryTypeScale.division).toBe(1);
  expect(ministryTypeScale.title).toBe(28);
  expect(ministryTypeScale.nameSpacing).toBe(0);
  expect(ministryTypeScale.divisionSpacing).toBe(0);
  expect(ministryTypeScale.titleSpacing).toBe(0);
  const alertValueColor = await page.locator('.stat--alert .stat__v').evaluate((value) => ({
    value: getComputedStyle(value).color,
    defaultText: getComputedStyle(document.body).color,
  }));
  expect(alertValueColor.value).toBe(alertValueColor.defaultText);
  await expect(page.locator('.q-head')).toHaveCSS('border-bottom-width', '0px');
  /* Guest is a fact about the applicant, and the queue row already says so in
     the applicant cell — the badge belongs to the card header, where the status
     of the request is the primary content (§3, rule 6). */
  const guestRow = page.locator('.q-row', { hasText: 'GST-2026-0042' });
  await expect(guestRow).toBeVisible();
  await guestRow.click();
  await expect(page.locator('.card-head__meta .audience-badge--guest')).toBeVisible();
  await page.locator('.ekh-side__item[data-view="queue"]').click();

  await page.locator('.ekh-side__item[data-view="reports"]').click();
  const reportStyle = await page.evaluate(() => {
    const bodyColor = getComputedStyle(document.body).color;
    const title = document.querySelector('.panel__title').getBoundingClientRect();
    const header = document.querySelector('.report-row--head > :first-child').getBoundingClientRect();
    const specialist = document.querySelector('.report-row__who').getBoundingClientRect();
    return {
      bodyColor,
      onTimeColor: getComputedStyle(document.querySelector('.stat--ok .stat__v')).color,
      meterColors: [...document.querySelectorAll('.meter__fill')].map((meter) => getComputedStyle(meter).backgroundColor),
      titleLeft: title.left,
      headerLeft: header.left,
      specialistLeft: specialist.left,
    };
  });
  expect(reportStyle.onTimeColor).toBe(reportStyle.bodyColor);
  expect(new Set(reportStyle.meterColors)).toEqual(new Set([reportStyle.bodyColor]));
  expect(Math.abs(reportStyle.headerLeft - reportStyle.titleLeft)).toBeLessThanOrEqual(1);
  expect(Math.abs(reportStyle.specialistLeft - reportStyle.titleLeft)).toBeLessThanOrEqual(1);
  await page.locator('.ekh-side__item[data-view="queue"]').click();

  /* §3: the right side is the bell only — the prototype platform switcher is
     dev chrome and is hidden in presentation mode. */
  await expect(page.locator('.topbar__actions > button')).toHaveCount(1);
  await expect(page.locator('.topbar__actions [data-act="notif-open"]')).toBeVisible();
  const profileTrigger = page.locator('.ekh-side__user[data-act="profile-open"]');
  await profileTrigger.click();
  await expect(profileTrigger).toHaveAttribute('aria-expanded', 'true');
  const profilePop = page.locator('#pop.ekh-profile-pop');
  await expect(profilePop).toBeVisible();
  const langRow = profilePop.locator('.dd.lang .dd-btn');
  await expect(langRow).toContainText('Язык');
  await expect(langRow.locator('#langCur')).toHaveText('Русский');
  /* §3: no leading globe beside the word "Язык" — the compact glyph exists
     only for the collapsed rail, where the label itself is hidden. */
  await expect(langRow.locator('.ekh-profile-pop__compact-icon')).toBeHidden();
  await expect(langRow.locator('.ekh-profile-pop__chev')).toBeVisible();
  await expect(profilePop.locator('[data-theme-choice="system"]')).toHaveAttribute('aria-pressed', /true|false/);
  await expect(profilePop.locator('[data-theme-choice]')).toHaveCount(3);
  await page.locator('[data-act="lock"]').click();
  /* Rule 42: the same lock component as ЦОН — modal on the blurred shell, not
     a second login canvas. */
  const ministryLock = page.locator('#lock-root .s-locked');
  await expect(ministryLock.locator('h1')).toHaveText('Рабочее место заблокировано');
  await expect(ministryLock.locator('.s-locked__brand')).toBeVisible();
  await expect(page.locator('#lock-pass')).toHaveValue('');
  const ministryLockLayout = await ministryLock.evaluate((element) => {
    const card = element.querySelector('.s-locked__card');
    const title = element.querySelector('h1');
    const cardStyle = getComputedStyle(card);
    return {
      overlay: getComputedStyle(element).backgroundColor,
      cardBackground: cardStyle.backgroundColor,
      cardRadius: ((v) => `${Math.round(Number.parseFloat(v) / (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--corner-k')) || 1) * 100) / 100}px`)(cardStyle.borderRadius), // the designed radius (§5 Corners)
      padTop: cardStyle.paddingTop,
      padLeft: cardStyle.paddingLeft,
      titleSize: getComputedStyle(title).fontSize,
      titleWeight: getComputedStyle(title).fontWeight,
      inputHeight: element.querySelector('.field__input').getBoundingClientRect().height,
      buttonHeight: element.querySelector('.btn--primary').getBoundingClientRect().height,
      shellBlurred: document.getElementById('app').classList.contains('is-blurred'),
      dialog: card.getAttribute('role') + '/' + card.getAttribute('aria-modal'),
    };
  });
  expect(ministryLockLayout.overlay).not.toBe('rgba(0, 0, 0, 0)');
  expect(ministryLockLayout.cardBackground).not.toBe('rgba(0, 0, 0, 0)');
  expect(ministryLockLayout.cardRadius).toBe('32px');
  expect(ministryLockLayout.padTop).toBe('40px');
  expect(ministryLockLayout.padLeft).toBe('32px');
  expect(ministryLockLayout.titleSize).toBe('24px');
  expect(ministryLockLayout.titleWeight).toBe('530');
  expect(ministryLockLayout.inputHeight).toBeCloseTo(56, 1);
  expect(ministryLockLayout.buttonHeight).toBeCloseTo(56, 1);
  expect(ministryLockLayout.shellBlurred).toBe(true);
  expect(ministryLockLayout.dialog).toBe('dialog/true');
  /* Escape must not lift the lock, and an empty password must not either. */
  await page.keyboard.press('Escape');
  await expect(ministryLock).toBeVisible();
  await page.locator('[data-act="unlock"]').click();
  await expect(page.locator('#lock-error')).toBeVisible();
  await expect(ministryLock).toBeVisible();
  await page.locator('#lock-pass').fill('demo');
  await page.locator('[data-act="unlock"]').click();
  await expect(page.locator('#lock-root')).toHaveCount(0);

  await page.locator('.ekh-side__item[data-view="overdue"]').click();
  const overdueBanner = page.locator('.banner--error').first();
  await expect(overdueBanner).toBeVisible();
  const overdueColors = await overdueBanner.evaluate((element) => ({
    text: getComputedStyle(element).color,
    icon: getComputedStyle(element.querySelector('.icon')).color,
  }));
  expect(overdueColors.icon).toBe(overdueColors.text);
  await page.locator('.ekh-side__item[data-view="queue"]').click();

  await page.locator('#top-search').fill('ТҶ');
  await page.locator('#top-search').fill('');
  await page.locator('.q-row').first().click();
  await expect(page.locator('#tabpanel')).toBeVisible();
  const ministryTabs = await page.locator('.card .tabs').evaluate((tabs) => {
    const selected = tabs.querySelector('.tab[aria-selected="true"]');
    return {
      radius: getComputedStyle(tabs).borderRadius,
      background: getComputedStyle(tabs).backgroundColor,
      selectedBackground: getComputedStyle(selected).backgroundColor,
      selectedBorderBottom: getComputedStyle(selected).borderBottomWidth,
    };
  });
  expect(ministryTabs.radius).toBe('999px');
  expect(ministryTabs.selectedBackground).not.toBe(ministryTabs.background);
  expect(ministryTabs.selectedBorderBottom).toBe('0px');
  await page.locator('[data-tab="docs"]').click();
  await page.locator('[data-tab="overview"]').click();

  const request = page.locator('[data-act="act-request"]');
  if (await request.count()) {
    await request.click();
    await expect(page.locator('#rm-type')).toBeVisible();
    await page.locator('[data-act="modal-cancel"]').click();
  }
  const decide = page.locator('[data-act="act-decide"]');
  if (await decide.count()) {
    await decide.click();
    await expect(page.locator('#overlay .modal[role="dialog"]')).toBeVisible();
    await page.locator('[data-act="modal-cancel"]').click();
  }
});

test('Ministry MFA error stays hidden until the code step itself fails', async ({ page }) => {
  await page.goto('/ministry/?lang=tg&theme=light');
  await page.locator('#l-pass').fill('demo');
  await page.locator('#l-pass').press('Enter');
  await expect(page.locator('.login__form--mfa')).toBeVisible();
  await expect(page.locator('#login-error')).toBeHidden();
  await page.locator('[data-act="login-enter"]').click();
  await expect(page.locator('#login-error')).toBeVisible();
  await expect(page.locator('#login-error')).toHaveText('Ҳамаи 6 рақами рамзи тасдиқро ворид кунед.');
  await expect(page.locator('.login__form--mfa')).toBeVisible();
});

test('Ministry Tajik mode localizes service and application details', async ({ page }) => {
  await page.goto('/ministry/?lang=tg&theme=light');
  await completeMinistryLogin(page);

  await expect(page.locator('.ekh-side__identity span')).toHaveText('Раёсати бақайдгирии ТҒТ');
  const accreditation = page.locator('.q-row[data-id="a8"]');
  await expect(accreditation).toContainText('Аккредитатсияи филиали ташкилоти хориҷӣ');
  await accreditation.click();

  await expect(page.locator('.card-head h1')).toHaveText('Аккредитатсияи филиали ташкилоти хориҷӣ');
  await expect(page.locator('.card-head__meta')).toContainText('Аккредитатсия');
  await expect(page.locator('.card-head__meta')).toContainText('Қарори чор чашм');
  await expect(page.locator('.card__main .panel').first()).toContainText('Аризадиҳанда');
  const mainLabels = await page.locator('.card__main .def__key').allTextContents();
  expect(mainLabels).toEqual(expect.arrayContaining(['Ном', 'РМА', 'Рақами бақайдгирӣ', 'Роҳбар', 'Телефон', 'Суроға', 'Номи ташкилоти асосӣ']));
  const sideLabels = await page.locator('.card__side .def__key').allTextContents();
  /* Status appears once, in the card header where it is the primary content
     (§3, rule 6) — the side list no longer repeats it. */
  expect(sideLabels).toEqual(expect.arrayContaining(['Афзалият', 'Иҷрокунанда', 'Раёсат', 'Боҷ']));
  expect(sideLabels).not.toContain('Ҳолат');
  await expect(page.locator('.card-head__meta .status-pill')).toBeVisible();
  await expect(page.locator('.card__side')).toContainText('Баланд');
  await expect(page.locator('.card__side .panel__title', { hasText: 'Амалҳо' })).toBeVisible();
});

test('Ministry workers can create a form and hand it to the shared review queue', async ({ page }) => {
  await page.goto('/ministry/?lang=ru&theme=light');
  await completeMinistryLogin(page);

  await page.locator('.ekh-side__item[data-view="forms"]').click();
  await expect(page.locator('.forms-catalog')).toBeVisible();
  await expect(page.locator('.form-row')).toHaveCount(4);
  /* Rule 26: the version strip carries status by background, with the text in
     title + .sr-only — no separate status pill wrapping a status icon. */
  await expect(page.locator('.form-row .form-mini-version')).toHaveCount(4);
  await expect(page.locator('.form-row .form-status')).toHaveCount(0);
  /* Identity lives in the profile popover, not on a catalogue panel head. */
  await expect(page.locator('.form-role')).toHaveCount(0);
  await expect(page.locator('.forms-catalog__head p')).toHaveCount(0);

  await page.locator('[data-act="form-create"]').click();
  await expect(page.locator('.form-builder-grid')).toBeVisible();
  await expect(page.locator('.mfb-step')).toHaveCount(7);
  await expect(page.locator('.mfb-step[aria-selected="true"]')).toContainText('Новые поля');
  /* Rule 22: the rail carries titles only — no per-step subtitle, no unexplained
     dot, no "7 шагов" counter restating the list. */
  await expect(page.locator('.mfb-step__text span')).toHaveCount(0);
  await expect(page.locator('.mfb-step__dot')).toHaveCount(0);
  await expect(page.locator('.mfb-pipeline__head span')).toHaveCount(0);
  /* Rule 6: status shows once, in the title row. */
  await expect(page.locator('.mfb-meta .form-status')).toHaveCount(0);
  await expect(page.locator('.form-builder-head .form-status')).toHaveCount(1);
  await page.locator('[data-form-name="ru"]').fill('Онлайн-регистрация общественного объединения');
  await page.locator('[data-form-name="tg"]').fill('Бақайдгирии онлайнии иттиҳодияи ҷамъиятӣ');
  await page.locator('[data-form-audience="guest"]').check();
  await page.locator('[data-act="form-add-field"]').click();
  await expect(page.locator('.mfb-palette')).toBeVisible();
  await page.locator('[data-act="form-add-field-type"][data-id="select"]').click();
  await expect(page.locator('.form-field-row')).toHaveCount(2);
  await page.locator('.form-field-row').last().locator('[data-form-field-label]').fill('Цель обращения');
  const ministryPreview = page.locator('.mfb-preview');
  if (!(await ministryPreview.isVisible())) {
    await page.locator('.mfb-preview-toggle').click();
    await expect(ministryPreview).toHaveClass(/is-open/);
  }
  await expect(ministryPreview).toContainText('Цель обращения');
  if (await page.locator('.mfb-preview__close').isVisible()) {
    await page.locator('.mfb-preview__close').click();
  }
  await page.locator('.mfb-step[data-id="route"]').click();
  await expect(page.locator('.mfb-editor')).toContainText('Ответственное подразделение');
  await page.locator('.mfb-step[data-id="fields"]').click();
  await page.locator('[data-act="form-save"]').click();
  await expect(page.locator('.form-builder-head .form-status .status-icon')).toHaveAttribute('aria-label', 'На stage');
  await page.locator('[data-act="form-send"]').click();
  await expect(page.locator('.form-builder-head .form-status .status-icon')).toHaveAttribute('aria-label', 'На проверке');
  await expect(page.locator('.form-lock-note')).toBeVisible();
  await expect(page.locator('[data-act="form-send"]')).toHaveCount(0);

  await page.goto('/admin/?lang=ru&theme=light&login=approver.demo');
  const row = page.locator('[data-key="JUS-07:1"]');
  await expect(row.locator('..')).toContainText('общественного объединения');
  await row.click();
  await page.locator('.dash-dialog [data-key="JUS-NGO:1"]').click();
  await expect(page.locator('.dash-dialog')).toContainText('Цель обращения');
});

test('TSON MFA reaches the shift dashboard and exposes operational start', async ({ page }) => {
  await page.goto('/tson/?lang=ru&theme=light');
  await page.locator('input[type="password"]').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  await expect(page.locator('.otp')).toBeVisible();
  await expectSameActionHeight(page, '.login__actions');
  const cells = page.locator('.otp__cell');
  for (let index = 0; index < 6; index += 1) await cells.nth(index).fill(String(index + 1));
  await expect(page.locator('.s-window [data-action="call"]')).toBeVisible();
  await expect(page).toHaveURL(/#\/idle/);
  await expect(page.locator('.topbar__bind')).toHaveText('Окно 1 · ЦОН район Сино');
  await page.goto('/tson/?lang=tg&theme=light');
  await expect(page.locator('.topbar__bind')).toHaveText('Тирезаи 1 · ЦОН ноҳияи Сино');
  await page.goto('/tson/?lang=ru&theme=light');
  await expect(page.locator('.topbar__bind')).toHaveText('Окно 1 · ЦОН район Сино');

  const operatorMenu = page.getByRole('button', { name: /меню оператора/i });
  await operatorMenu.click();
  await expect(operatorMenu).toHaveAttribute('aria-expanded', 'true');
  const menu = page.locator('#layers [role="menu"]');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitemradio', { name: /^Руководство/ }).locator('use').first())
    .toHaveAttribute('href', '/design-system/assets/icons.svg#i-manager');
  await expect(menu.getByRole('menuitem', { name: 'Завершить смену' }).locator('use'))
    .toHaveAttribute('href', '/design-system/assets/icons.svg#i-clock-check');
  const systemThemeChoice = menu.getByRole('button', { name: 'Как в системе' });
  await expect(systemThemeChoice.locator('use'))
    .toHaveAttribute('href', '/design-system/assets/icons.svg#i-theme-system');
  const menuGeometry = await menu.evaluate((element) => {
    const style = (node) => getComputedStyle(node);
    const systemIcon = element.querySelector('[aria-label="Как в системе"] .icon');
    const shortcut = element.querySelector('.menu__kbd');
    return {
      systemIcon: [style(systemIcon).width, style(systemIcon).height],
      shortcut: {
        padding: [style(shortcut).paddingTop, style(shortcut).paddingRight],
        radius: ((v) => `${Math.round(Number.parseFloat(v) / (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--corner-k')) || 1) * 100) / 100}px`)(style(shortcut).borderRadius), // the designed radius (§5 Corners)
        fontSize: style(shortcut).fontSize,
      },
      dividerMargins: [...element.querySelectorAll(':scope > .rule')]
        .map((rule) => [style(rule).marginTop, style(rule).marginBottom]),
    };
  });
  expect(menuGeometry.systemIcon).toEqual(['16px', '16px']);
  expect(menuGeometry.shortcut).toEqual({ padding: ['4px', '8px'], radius: '14px', fontSize: '13px' });
  expect(menuGeometry.dividerMargins).toEqual(expect.arrayContaining([['8px', '8px']]));
  await operatorMenu.click();
  await expect(operatorMenu).toHaveAttribute('aria-expanded', 'false');

  await startReception(page);
  const identify = page.locator('.s-identify');
  await expect(identify).toBeVisible();
  await expect(identify.locator('.s-gate__lead')).toHaveCount(0);
  // Reception starts with one question to the registry, not with a method:
  // the operator picks what to search by; no method or script exists yet.
  // The search takes a document: a phone number changes hands, a passport does not.
  await expect(identify.getByRole('tab')).toHaveText(['Паспорт', 'ИНН']);
  await expect(identify.getByRole('tab', { name: 'Паспорт' })).toHaveAttribute('aria-selected', 'true');
  await expect(identify.locator('.s-identify__steps')).toHaveCount(0);
  const lookup = identify.getByLabel('Серия и номер паспорта');
  await expect(lookup).toBeFocused();
  await lookup.fill('A12345678');
  await expect(lookup).toHaveValue('A 12 345 678');
  // The ticket rides in the header, not on a row of its own.
  await expect(page.locator('.topbar__no')).toHaveText('Талон A028');
  await expect(page.locator('.topbar__steps')).toBeHidden();
  // Keep the action inside the search field, clear of the typed value.
  const lookupBlock = await identify.evaluate((element) => {
    const seg = element.querySelector('.s-identify__form .seg').getBoundingClientRect();
    const wrap = element.querySelector('.field--lookup .field__wrap');
    const field = wrap.getBoundingClientRect();
    const input = wrap.querySelector('input').getBoundingClientRect();
    const button = wrap.querySelector('.btn--primary').getBoundingClientRect();
    return {
      segToField: field.top - seg.bottom,
      insets: [button.top - field.top, field.right - button.right, field.bottom - button.bottom],
      gap: button.left - input.right,
    };
  });
  expect(lookupBlock.segToField).toBe(16);
  expect(lookupBlock.insets).toEqual([8, 8, 8]);
  expect(lookupBlock.gap).toBeGreaterThanOrEqual(0);
  await lookup.press('Enter');
  await expect(identify.locator('.s-identify__result-title')).toHaveText('Профиль найден');

  const identifyLayout = await identify.evaluate((element) => {
    const title = element.querySelector('h1');
    const card = element.querySelector('.s-identify__card');
    const body = element.querySelector('.s-identify__body');
    return {
      titleSize: getComputedStyle(title).fontSize,
      titleWeight: getComputedStyle(title).fontWeight,
      cardWidth: Math.round(card.getBoundingClientRect().width),
      nestedPanels: body.querySelectorAll('.panel').length,
    };
  });
  expect(identifyLayout.titleSize).toBe('28px');
  expect(identifyLayout.titleWeight).toBe('600');
  expect(identifyLayout.cardWidth).toBe(560);
  expect(identifyLayout.nestedPanels).toBe(0);

  // QR is the first method and needs no button: the code and the words for the
  // citizen are the waiting state.
  await expect(identify.getByRole('tab', { name: 'QR-код' })).toHaveAttribute('aria-selected', 'true');
  await expect(identify.locator('.qr__code svg')).toBeVisible();
  await expect(identify.locator('.s-identify__ask-title')).toHaveText('Попросите отсканировать код');
  await expect(identify.locator('.s-identify__body .btn--primary')).toHaveCount(0);
  const cardHeight = () => identify.locator('.s-identify__card').evaluate(el => el.offsetHeight);
  const qrHeight = await cardHeight();

  // 3 switches to SMS — and stays in the workstation. The prototype's platform
  // shortcut listens to the same digits and used to win the race.
  await page.keyboard.press('3');
  await expect(page).toHaveURL(/\/tson\//);
  await expect(identify.getByRole('tab', { name: 'SMS' })).toHaveAttribute('aria-selected', 'true');
  await expect(identify.locator('.s-identify__lead')).toContainText('•••• 45 67');
  // Switching the method never moves the card.
  expect(await cardHeight()).toBe(qrHeight);

  await identify.getByRole('button', { name: 'Сверить лицо' }).click();
  const faceTile = identify.locator('.facescan--embed');
  await expect(faceTile).toBeVisible();
  await expect(faceTile.locator('.face-scan')).toBeVisible();
  await expect(faceTile).toHaveClass(/facescan--scanning/, { timeout: 5000 });
  await expect(identify.locator('.facescan__caption')).toContainText('сверяем с профилем');

  await page.keyboard.press('Control+l');
  const lock = page.locator('.s-locked');
  const card = page.locator('.s-locked__card');
  await expect(lock.locator('h1')).toHaveText('Рабочее место заблокировано');
  await expect(lock.locator('.s-locked__brand')).toBeVisible();
  await expect(lock.locator('.s-locked__legend')).toContainText('Сессия действует только на этом рабочем месте');
  const lockLayout = await lock.evaluate((element) => {
    const card = element.querySelector('.s-locked__card');
    const title = element.querySelector('h1');
    const hint = element.querySelector('.login__heading p');
    const input = element.querySelector('.field__input');
    const button = element.querySelector('.btn--primary');
    const icon = element.querySelector('.s-locked__icon');
    const brand = element.querySelector('.s-locked__brand');
    const cardStyle = getComputedStyle(card);
    const iconBox = icon.getBoundingClientRect();
    const titleBox = title.getBoundingClientRect();
    const hintBox = hint.getBoundingClientRect();
    const inputBox = input.getBoundingClientRect();
    const buttonBox = button.getBoundingClientRect();
    return {
      overlay: getComputedStyle(element).backgroundColor,
      cardBackground: cardStyle.backgroundColor,
      cardRadius: ((v) => `${Math.round(Number.parseFloat(v) / (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--corner-k')) || 1) * 100) / 100}px`)(cardStyle.borderRadius), // the designed radius (§5 Corners)
      padTop: cardStyle.paddingTop,
      padRight: cardStyle.paddingRight,
      padBottom: cardStyle.paddingBottom,
      padLeft: cardStyle.paddingLeft,
      titleWeight: getComputedStyle(title).fontWeight,
      titleSize: getComputedStyle(title).fontSize,
      hintWeight: getComputedStyle(hint).fontWeight,
      titleLines: title.getClientRects().length,
      titleHeight: titleBox.height,
      inputHeight: inputBox.height,
      buttonHeight: buttonBox.height,
      iconSize: iconBox.width,
      brandLeft: brand.getBoundingClientRect().left,
      iconToTitle: titleBox.top - iconBox.bottom,
      titleToHint: hintBox.top - titleBox.bottom,
      hintToInput: inputBox.top - hintBox.bottom,
      inputToButton: buttonBox.top - inputBox.bottom,
      shellBlurred: document.getElementById('shell').classList.contains('is-blurred'),
    };
  });
  expect(lockLayout.overlay).not.toBe('rgba(0, 0, 0, 0)');
  expect(lockLayout.cardBackground).not.toBe('rgba(0, 0, 0, 0)');
  expect(lockLayout.cardRadius).toBe('32px');
  expect(lockLayout.padTop).toBe('40px');
  expect(lockLayout.padRight).toBe('32px');
  expect(lockLayout.padBottom).toBe('32px');
  expect(lockLayout.padLeft).toBe('32px');
  expect(lockLayout.titleWeight).toBe('530');
  expect(lockLayout.titleSize).toBe('24px');
  expect(lockLayout.hintWeight).toBe('400');
  expect(lockLayout.titleLines).toBe(1);
  expect(lockLayout.titleHeight).toBeCloseTo(23.0, 1);
  expect(lockLayout.inputHeight).toBeCloseTo(56, 1);
  expect(lockLayout.buttonHeight).toBeCloseTo(56, 1);
  expect(lockLayout.iconSize).toBeCloseTo(51.2, 1);
  expect(lockLayout.brandLeft).toBeLessThan(80);
  expect(lockLayout.iconToTitle).toBeCloseTo(25.6, 1);
  expect(lockLayout.titleToHint).toBeCloseTo(6.4, 1);
  expect(lockLayout.hintToInput).toBeCloseTo(25.6, 1);
  expect(lockLayout.inputToButton).toBeCloseTo(12.8, 1);
  expect(lockLayout.shellBlurred).toBe(true);
  await expect(card).toBeVisible();
});

test('TSON and Ministry operator session survives a normal reload', async ({ page }) => {
  await page.goto('/tson/?lang=ru&theme=light');
  await page.locator('input[type="password"]').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  const tsonOtp = page.locator('.otp__cell');
  for (let index = 0; index < 6; index += 1) await tsonOtp.nth(index).fill(String(index + 1));
  await startReception(page);
  await expect(page.locator('.s-identify')).toBeVisible();
  await page.reload();
  await expect(page.locator('.s-window [data-action="call"]')).toBeVisible();
  await expect(page.locator('.login')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/idle/);

  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'R', metaKey: true, ctrlKey: true, shiftKey: true, bubbles: true,
  })));
  await page.reload();
  await expect(page.locator('.login')).toBeVisible();
  await expect(page.locator('.s-window')).toHaveCount(0);

  await page.goto('/ministry/?lang=ru&theme=light');
  await completeMinistryLogin(page);
  await expect(page.locator('#app')).toBeVisible();
  await page.reload();
  await expect(page.locator('#app')).toBeVisible();
  await expect(page.locator('.login')).toHaveCount(0);
});

test('TSON demo roles expose both dashboards, drill-down and guest reception', async ({ page }) => {
  // dev=1 because the dashboard's simulated states (high queue, empty, loading,
  // error) moved out of the page's own chrome into the demo panel, where the
  // rest of the simulation lives. Without developer mode they are unreachable,
  // which is the point: an operator can no longer "select an error".
  await page.goto('/tson/?lang=ru&theme=light&dev=1');
  await page.locator('input[type="password"]').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  const cells = page.locator('.otp__cell');
  for (let index = 0; index < 6; index += 1) await cells.nth(index).fill(String(index + 1));
  // The whole shift fits one window from 720px up (§3 Workstation idle).
  expect(await page.locator('#screen').evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
  // Operator's own figures: visits, then their three outcomes, then time.
  const idleKpis = page.locator('.s-idle__kpi');
  await expect(idleKpis).toHaveCount(5);
  await expect(idleKpis.locator('.kpi__label'))
    .toHaveText(['Визиты', 'Заявления', 'Консультации', 'Выдачи', 'Среднее время']);
  for (const [index, iconName] of ['users', 'doc', 'chat', 'doc-check', 'clock'].entries()) {
    await expect(idleKpis.nth(index).locator('.s-idle__kpi-icon use'))
      .toHaveAttribute('href', `/design-system/assets/icons.svg#i-${iconName}`);
  }
  const idleKpiColors = await idleKpis.locator('.s-idle__kpi-icon').evaluateAll((icons) =>
    icons.map(icon => getComputedStyle(icon).color));
  // Colour is kept for status, so the five pictograms share one quiet ink.
  expect(new Set(idleKpiColors).size).toBe(1);
  const idleFigures = await idleKpis.locator('.kpi__value').allInnerTexts();
  const [idleVisits, ...idleOutcomes] = idleFigures.slice(0, 4).map(Number);
  // A visit is always one of the three outcomes.
  expect(idleOutcomes.reduce((a, b) => a + b, 0)).toBe(idleVisits);
  // Five KPIs share one row on the 1280px+ workstation.
  const idleKpiTops = await idleKpis.evaluateAll((cards) => cards.map(card => Math.round(card.getBoundingClientRect().top)));
  expect(new Set(idleKpiTops).size).toBe(1);
  await expect(idleKpis.locator('.kpi__label').first()).toHaveCSS('font-weight', '400');
  await expect(page.locator('.s-idle__tools .btn--ghost').first()).toHaveCSS('font-size', '15px');
  await expect(page.locator('.s-idle__tools .btn--ghost').first()).toHaveCSS('font-weight', '530');
  const operatorMenuColor = await page.locator('.topbar__operator').evaluate((button) => ({
    actual: getComputedStyle(button).color,
    expected: getComputedStyle(document.body).color,
  }));
  expect(operatorMenuColor.actual).toBe(operatorMenuColor.expected);

  await page.getByRole('button', { name: /меню оператора/i }).click();
  await page.getByRole('menuitemradio', { name: /Руководитель отделения/ }).click();
  await expect(page).toHaveURL(/#\/dashboard-center/);
  await expect(page.locator('.dashboard-kpis .kpi')).toHaveCount(5);
  // The head of the center sees the operators' figures, summed: same five
  // words, and window 1's row is exactly what its operator saw at home.
  await expect(page.locator('.dashboard-kpis .kpi__label'))
    .toHaveText(['Визиты', 'Заявления', 'Консультации', 'Выдачи', 'Среднее время']);
  await expect(page.locator('.window-table')).toBeVisible();
  const windowOne = await page.locator('.window-table tbody tr').first()
    .locator('td:nth-child(n+4):not(.data-table__go)').allInnerTexts();
  expect(windowOne.map(text => text.replace(/\s+/g, ' ').trim()))
    .toEqual([...idleFigures.slice(0, 4), idleFigures[4].replace(/\s+/g, ' ').trim()]);
  const centerSums = await page.locator('.window-table tbody tr').evaluateAll((rows) => {
    const sums = [0, 0, 0, 0];
    for (const row of rows) {
      const cells = [...row.querySelectorAll('td')].slice(3, 7).map(td => Number(td.innerText.trim()));
      cells.forEach((value, index) => { if (!Number.isNaN(value)) sums[index] += value; });
    }
    return sums.map(String);
  });
  expect((await page.locator('.dashboard-kpis .kpi__value').allInnerTexts()).slice(0, 4)).toEqual(centerSums);
  await expect(page.locator('.dashboard')).toHaveCSS('padding-top', '24px');
  await expect(page.getByText(/Демо-данные/)).toHaveCount(0);
  await expect(page.locator('.dashboard-period-filter .ekh-filter__field')).toHaveCSS('width', '140px');
  const centerOverviewGaps = await page.locator('.dashboard-overview').evaluate((overview) => {
    const kpis = overview.querySelector(':scope > .dashboard-kpis');
    const grid = overview.querySelector(':scope > .dashboard-grid');
    const panels = [...grid.children];
    return {
      vertical: grid.getBoundingClientRect().top - kpis.getBoundingClientRect().bottom,
      horizontal: panels[1].getBoundingClientRect().left - panels[0].getBoundingClientRect().right,
    };
  });
  // Rows of the page stand 24px apart, cards inside a row 16px (§3).
  expect(centerOverviewGaps.vertical).toBeCloseTo(24, 0);
  expect(centerOverviewGaps.horizontal).toBeCloseTo(16, 0);
  const centerKpiAlignment = await page.locator('.dashboard-kpis .kpi').evaluateAll((cards) => ({
    heights: cards.map(card => card.getBoundingClientRect().height),
    contextBottoms: cards.map(card => card.querySelector('.kpi__context').getBoundingClientRect().bottom),
  }));
  expect(new Set(centerKpiAlignment.heights).size).toBe(1);
  expect(Math.max(...centerKpiAlignment.contextBottoms) - Math.min(...centerKpiAlignment.contextBottoms))
    .toBeLessThan(0.5);
  await expect(page.locator('.dashboard-table-section > .h3'))
    .toHaveCSS('margin-bottom', '0px');
  const centerTableGeometry = await page.locator('.dashboard-table-section').evaluate((section) => {
    const table = section.querySelector('.window-table');
    const lastCells = [...table.querySelectorAll('tbody tr:last-child td')];
    const sectionRect = section.getBoundingClientRect();
    const tableRect = table.getBoundingClientRect();
    const firstCellStyle = getComputedStyle(table.querySelector('tbody td'));
    const lastCellStyle = getComputedStyle(lastCells[0]);
    return {
      sectionLeft: sectionRect.left,
      sectionRight: sectionRect.right,
      tableLeft: tableRect.left,
      tableRight: tableRect.right,
      sectionPaddingTop: getComputedStyle(section).paddingTop,
      sectionPaddingBottom: getComputedStyle(section).paddingBottom,
      sectionOverflow: getComputedStyle(section).overflow,
      rowPaddingBottom: firstCellStyle.paddingBottom,
      lastBorderBottom: lastCellStyle.borderBottomWidth,
    };
  });
  expect(centerTableGeometry.tableLeft).toBeCloseTo(centerTableGeometry.sectionLeft + 1, 0);
  expect(centerTableGeometry.tableRight).toBeCloseTo(centerTableGeometry.sectionRight - 1, 0);
  expect(centerTableGeometry.sectionPaddingTop).toBe('24px');
  expect(centerTableGeometry.sectionPaddingBottom).toBe('0px');
  expect(centerTableGeometry.sectionOverflow).toBe('hidden');
  expect(centerTableGeometry.rowPaddingBottom).toBe('12px');
  expect(centerTableGeometry.lastBorderBottom).toBe('0px');
  const columnAlignment = await page.locator('.window-table').evaluate((table) => {
    const headers = [...table.querySelectorAll('thead th:not(.data-table__go)')];
    const cells = [...table.querySelectorAll('tbody tr:first-child td:not(.data-table__go)')];
    return headers.map((header, index) => {
      const titleRange = document.createRange();
      titleRange.selectNodeContents(header);
      const titleRect = titleRange.getBoundingClientRect();
      const valueRange = document.createRange();
      valueRange.selectNodeContents(cells[index]);
      const valueRect = valueRange.getBoundingClientRect();
      // The first column names the row and starts at the left edge; figures share a centre.
      return {
        headerAlign: getComputedStyle(header).textAlign,
        cellAlign: getComputedStyle(cells[index]).textAlign,
        difference: Math.abs(index
          ? (titleRect.left + titleRect.width / 2) - (valueRect.left + valueRect.width / 2)
          : titleRect.left - valueRect.left),
      };
    });
  });
  for (const [index, column] of columnAlignment.entries()) {
    expect(column.headerAlign).toBe(index ? 'center' : 'left');
    expect(column.cellAlign).toBe(index ? 'center' : 'left');
    expect(column.difference).toBeLessThan(1);
  }
  const queueGeometry = await page.locator('.dashboard-queue-section').evaluate((section) => {
    const grid = section.querySelector('.queue-grid');
    const card = section.querySelector('.queue-card');
    const metrics = card.querySelector('.queue-card__metrics');
    const sectionRect = section.getBoundingClientRect();
    const gridRect = grid.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    return {
      background: getComputedStyle(card).backgroundColor,
      borderStyle: getComputedStyle(card).borderStyle,
      cardHeight: cardRect.height,
      cardsBottomInset: sectionRect.bottom - gridRect.bottom,
      sectionBottomPadding: parseFloat(getComputedStyle(section).paddingBottom),
      metricsBelowTitle: metrics.getBoundingClientRect().top > card.querySelector('.queue-card__head').getBoundingClientRect().bottom,
    };
  });
  expect(queueGeometry.background).toBe('rgba(0, 0, 0, 0)');
  expect(queueGeometry.borderStyle).toBe('solid');
  expect(queueGeometry.cardHeight).toBeGreaterThanOrEqual(160);
  expect(queueGeometry.cardsBottomInset).toBeCloseTo(queueGeometry.sectionBottomPadding + 1, 0);
  expect(queueGeometry.metricsBelowTitle).toBe(true);
  const queueHeadAlignment = await page.locator('.dashboard-queue-head').evaluate((head) => {
    const title = head.querySelector('h2').getBoundingClientRect();
    const caption = head.querySelector('span').getBoundingClientRect();
    return {
      direction: getComputedStyle(head).flexDirection,
      leftDifference: Math.abs(title.left - caption.left),
      captionGap: caption.top - title.bottom,
    };
  });
  expect(queueHeadAlignment.direction).toBe('column');
  expect(queueHeadAlignment.leftDifference).toBeLessThan(0.5);
  expect(queueHeadAlignment.captionGap).toBeCloseTo(4, 0);
  // The normal state is a neutral check: only what needs a look has colour.
  const working = page.locator('.window-table .status-icon').first();
  await expect(working).toHaveAttribute('aria-label', 'Работает');
  await expect(working).toHaveClass(/status-icon--neutral/);
  await expect(working).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.window-table .status-icon[aria-label="Перерыв"] use'))
    .toHaveAttribute('href', '/design-system/assets/icons.svg#i-pause');
  await expect(page.locator('.window-table .status-icon[aria-label="Закрыто"] use'))
    .toHaveAttribute('href', '/design-system/assets/icons.svg#i-x-strong');
  const scenario = async (name) => {
    await page.keyboard.press('`');
    await page.locator('.demo').getByRole('link', { name, exact: true }).click();
    await page.keyboard.press('`');
  };
  // A surge is told once: words under the title, one red clock on its zone.
  await scenario('Высокая очередь');
  await expect(page.locator('.dashboard-queue-head span')).toContainText('дольше');
  await expect(page.locator('.dashboard .banner')).toHaveCount(0);
  await scenario('За период нет данных');
  await expect(page.locator('.dashboard-state')).toContainText('За выбранный период визитов нет');
  await scenario('Загрузка');
  await expect(page.locator('.dashboard .skel').first()).toBeVisible();
  await scenario('Данные не обновились');
  await expect(page.locator('.dashboard-state')).toContainText('Не удалось обновить данные');
  await scenario('Сегодня');
  await page.getByRole('button', { name: /меню оператора/i }).click();
  await page.getByRole('menuitemradio', { name: /^Руководство/ }).click();
  await expect(page).toHaveURL(/#\/dashboard-leadership/);
  await expect(page.locator('.dashboard')).toHaveCSS('padding-top', '24px');
  await expect(page.locator('.dashboard-head')).toHaveCSS('align-items', 'center');
  await expect(page.locator('.dashboard-period-filter .ekh-filter__field')).toHaveCSS('width', '140px');
  // Cross-document view transitions briefly overlay the old and new dashboard
  // geometry. Wait for the final 24px overview gap before measuring both axes.
  await page.waitForFunction(() => {
    const overview = document.querySelector('.dashboard-overview');
    const kpis = overview?.querySelector(':scope > .dashboard-kpis');
    const grid = overview?.querySelector(':scope > .dashboard-grid');
    if (!kpis || !grid) return false;
    return Math.abs(grid.getBoundingClientRect().top - kpis.getBoundingClientRect().bottom - 24) < 0.5;
  });
  const overviewGaps = await page.locator('.dashboard-overview').evaluate((overview) => {
    const kpis = overview.querySelector(':scope > .dashboard-kpis');
    const grid = overview.querySelector(':scope > .dashboard-grid');
    const panels = [...grid.children];
    return {
      vertical: grid.getBoundingClientRect().top - kpis.getBoundingClientRect().bottom,
      horizontal: panels[1].getBoundingClientRect().left - panels[0].getBoundingClientRect().right,
    };
  });
  expect(overviewGaps.vertical).toBeCloseTo(24, 0);
  expect(overviewGaps.horizontal).toBeCloseTo(16, 0);
  const leadershipHeaderGap = await page.locator('.dashboard-head').evaluate((header) =>
    header.nextElementSibling.getBoundingClientRect().top - header.getBoundingClientRect().bottom);
  expect(leadershipHeaderGap).toBeCloseTo(24, 0);
  const networkColumnAlignment = await page.locator('.dashboard-table-section .data-table').evaluate((table) => {
    const headers = [...table.querySelectorAll('thead th:not(.data-table__go)')].slice(1);
    const cells = [...table.querySelectorAll('tbody tr:first-child td:not(.data-table__go)')].slice(1);
    return {
      identityColumnIsLeftAligned: !table.querySelector('tbody tr:first-child td:first-child .table-title-align'),
      columns: headers.map((header, index) => {
        const titleRange = document.createRange();
        titleRange.selectNodeContents(header);
        const titleRect = titleRange.getBoundingClientRect();
        const valueRange = document.createRange();
        valueRange.selectNodeContents(cells[index]);
        const valueRect = valueRange.getBoundingClientRect();
        return Math.abs((titleRect.left + titleRect.width / 2) - (valueRect.left + valueRect.width / 2));
      }),
    };
  });
  expect(networkColumnAlignment.identityColumnIsLeftAligned).toBe(true);
  for (const difference of networkColumnAlignment.columns) expect(difference).toBeLessThan(1);
  const weekChart = page.locator('.week-chart');
  const weekDays = await weekChart.locator('.week-chart__day').allTextContents();
  expect(weekDays.map((day) => day.replace(/\.$/, ''))).toEqual(['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']);
  await expect(weekChart.locator('.week-chart__row')).toHaveCount(7);
  await expect(weekChart.locator('.week-chart__row').first()).not.toHaveClass(/week-chart__row--peak/);
  await expect(weekChart.locator('.week-chart__row').last()).toHaveClass(/week-chart__row--peak/);
  await expect(weekChart.locator('.week-chart__row--peak .week-chart__value')).toHaveText(/2\s485/);
  const weekFills = await weekChart.locator('.week-chart__fill').evaluateAll((fills) =>
    fills.map((el) => el.getBoundingClientRect().width),
  );
  expect(Math.max(...weekFills)).toBe(weekFills.at(-1));
  const networkTotal = await page.locator('.dashboard-table-section tbody .data-row td:nth-child(2)').evaluateAll((cells) =>
    cells.reduce((sum, cell) => sum + Number(cell.textContent.replace(/\s/g, '')), 0),
  );
  // The card, the seven days and the table are one number counted three ways.
  const number = text => Number(text.replace(/\s/g, ''));
  expect(number(await page.locator('.dashboard-kpis .kpi__value').first().innerText())).toBe(networkTotal);
  const days = await weekChart.locator('.week-chart__value').allTextContents();
  expect(days.reduce((sum, text) => sum + number(text), 0)).toBe(networkTotal);
  // The audience filter is gone: it only hid bars in one section while sitting
  // beside filters that change the whole screen. Distribution always shows all
  // three audiences, and the region filter now syncs to the URL (§7).
  await expect(page.locator('.audience-bar')).toHaveCount(3);
  await expect(page.locator('.audience-bar__value')).toHaveText(['60%', '25%', '15%']);
  const audienceChart = await page.locator('.dashboard-section:has(.audience-bars)').evaluate((section) => {
    const title = section.querySelector('.h3');
    const value = section.querySelector('.audience-bar__value');
    const fill = section.querySelector('.audience-bar__fill');
    const fillStyle = getComputedStyle(fill);
    const fills = [...section.querySelectorAll('.audience-bar__fill')].map((el, index) => {
      const box = el.getBoundingClientRect();
      const label = section.querySelectorAll('.audience-bar__label')[index];
      return {
        width: box.width,
        height: box.height,
        fillToLabel: label.getBoundingClientRect().top - box.bottom,
      };
    });
    return {
      titleLines: title.getClientRects().length,
      titleWhiteSpace: getComputedStyle(title).whiteSpace,
      titleToValue: value.getBoundingClientRect().top - title.getBoundingClientRect().bottom,
      plotMinHeight: getComputedStyle(section.querySelector('.audience-bars')).minHeight,
      radius: {
        top: ((v) => `${Math.round(Number.parseFloat(v) / (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--corner-k')) || 1) * 100) / 100}px`)(fillStyle.borderTopLeftRadius), // the designed radius (§5 Corners)
        bottom: ((v) => `${Math.round(Number.parseFloat(v) / (Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--corner-k')) || 1) * 100) / 100}px`)(fillStyle.borderBottomLeftRadius),
      },
      fills,
    };
  });
  expect(audienceChart.titleLines).toBe(1);
  expect(audienceChart.titleWhiteSpace).toBe('nowrap');
  expect(audienceChart.titleToValue).toBeGreaterThanOrEqual(20);
  expect(audienceChart.titleToValue).toBeLessThan(48);
  expect(audienceChart.plotMinHeight).toBe('190px');
  expect(audienceChart.radius).toEqual({ top: '8px', bottom: '8px' });
  expect(audienceChart.fills.every((bar) => bar.fillToLabel >= 12)).toBe(true);
  expect(audienceChart.fills).toHaveLength(3);
  expect(audienceChart.fills[0].width).toBeCloseTo(64, 0);
  expect(audienceChart.fills[0].height).toBeGreaterThan(audienceChart.fills[0].width);
  expect(audienceChart.fills[0].height).toBeGreaterThan(audienceChart.fills[1].height);
  expect(audienceChart.fills[1].height).toBeGreaterThan(audienceChart.fills[2].height);
  await page.getByLabel('Регион', { exact: true }).selectOption('sughd');
  await expect(page).toHaveURL(/region=sughd/);
  await expect(page.locator('.dashboard-table-section tbody .data-row')).toHaveCount(1);
  await page.getByLabel('Регион', { exact: true }).selectOption('all');
  await page.locator('.dashboard-table-section tbody .data-row').first().click();
  await expect(page).toHaveURL(/#\/dashboard-center/);

  await page.getByRole('button', { name: /меню оператора/i }).click();
  await page.getByRole('menuitemradio', { name: /^Оператор/ }).click();
  await startReception(page);
  await page.getByRole('button', { name: /Продолжить как гость/ }).click();
  await expect(page.locator('.topbar__who')).toHaveText('Гость');
  await expect(page.locator('.topbar__visit--open')).toHaveCount(0);
  // One service is open to a guest, so there is nothing to search: the screen
  // says why the ticket's own service is out of reach and offers that one.
  const service = page.locator('.s-service');
  await expect(service.locator('.banner')).toContainText('«Замена паспорта» нужен профиль');
  await expect(page.locator('.s-catalog')).toHaveCount(0);
  await service.getByRole('button', { name: 'Найти или создать профиль' }).click();
  await expect(page).toHaveURL(/#\/identify/);
  await expect(page.locator('.topbar__no')).toHaveText('Талон A028');
  await page.getByRole('button', { name: /Продолжить как гость/ }).click();
  await service.getByRole('button', { name: 'Начать оформление' }).click();
  await expect(page.locator('.s-form__form')).toBeVisible();
});

async function confirmPhone(gate, phone) {
  await gate.getByLabel('Номер телефона').fill(phone);
  await gate.getByRole('button', { name: 'Отправить код' }).click();
  const cells = gate.locator('.otp__cell');
  await expect(cells.first()).toBeVisible();
  for (let index = 0; index < 6; index += 1) await cells.nth(index).fill(String(index + 2));
}

/* Both pages through the scanner: each one fills its own fields. */
async function scanPassport(page) {
  const scan = page.getByRole('button', { name: 'Сканировать разворот' });
  await scan.click();
  await expect(page.locator('[name="full"]')).not.toHaveValue('');
  await page.getByRole('tab', { name: /Регистрация/ }).click();
  await scan.click();
  await expect(page.locator('[name="address"]')).not.toHaveValue('');
}

test('TSON demo: any unknown number can continue down the registered path', async ({ page }) => {
  await page.goto('/tson/?lang=ru&theme=light&dev=1');
  const demo = page.locator('.demo');
  await expect(demo).toBeAttached();
  await page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: '`', bubbles: true })));
  await demo.getByRole('button', { name: 'MFA пройдена', exact: true }).click();
  await demo.getByRole('button', { name: 'Привязка ок', exact: true }).click();
  await demo.getByRole('button', { name: 'Начать приём', exact: true }).click();
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();

  const identify = page.locator('.s-identify');
  const lookup = identify.getByLabel('Серия и номер паспорта');
  await lookup.fill('A93240902');
  await lookup.press('Enter');
  await expect(identify.locator('.s-identify__result-title')).toHaveText('Профиля нет');
  // The demo row is labelled as such and sits below the live actions.
  await expect(identify.locator('.s-identify__demo .demo-row > span')).toHaveText('Демо');
  await identify.getByRole('button', { name: 'Продолжить как зарегистрированный' }).click();

  // Same found branch as a real hit — the typed value is kept, every method works.
  await expect(identify.locator('.s-identify__result-title')).toHaveText('Профиль найден');
  await expect(identify.locator('.s-identify__result-sub')).toHaveText('A 93 240 902');
  await expect(identify.getByRole('tab')).toHaveText(['QR-код', 'IMZO', 'SMS']);
  await identify.getByRole('tab', { name: 'SMS' }).click();
  await identify.getByRole('button', { name: 'Отправить код' }).click();
  const cells = identify.locator('.otp__cell');
  for (let index = 0; index < 6; index += 1) await cells.nth(index).fill(String(index + 2));
  await expect(page).toHaveURL(/#\/choose/);
  await expect(page.locator('.topbar__visit--open')).toHaveCount(0);
  await page.locator('.s-service .btn--primary').click();
  await expect(page).toHaveURL(/#\/consent/);
});

test('TSON identification asks the registry first and branches on the answer', async ({ page }) => {
  await page.goto('/tson/?lang=ru&theme=light&dev=1');
  const demo = page.locator('.demo');
  await expect(demo).toBeAttached();
  await page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: '`', bubbles: true })));
  await demo.getByRole('button', { name: 'MFA пройдена', exact: true }).click();
  await demo.getByRole('button', { name: 'Привязка ок', exact: true }).click();
  await demo.getByRole('button', { name: 'Начать приём', exact: true }).click();
  // The face fault drives the registration's third step into its fallback.
  await demo.locator('summary', { hasText: 'Сбои' }).click();
  await demo.getByRole('button', { name: 'Лицо не совпало', exact: true }).click();
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();

  const identify = page.locator('.s-identify');
  const passport = identify.getByLabel('Серия и номер паспорта');
  const inn = identify.getByRole('textbox', { name: 'ИНН гражданина' });

  // An incomplete value never reaches the registry.
  await passport.fill('A123');
  await identify.getByRole('button', { name: 'Найти профиль' }).click();
  await expect(identify.locator('.field__error')).toContainText('8 цифр');

  // A series without its letter is refused; typed on a Russian layout it still
  // finds the profile.
  await passport.fill('12345678');
  await passport.press('Enter');
  await expect(identify.locator('.field__error')).toContainText('Буква серии');
  await passport.fill('а12345678');
  await expect(passport).toHaveValue('A 12 345 678');
  await passport.press('Enter');
  await expect(identify.locator('.s-identify__result-title')).toHaveText('Профиль найден');
  await expect(identify.locator('.s-identify__result-sub')).toHaveText('A 12 345 678');
  await expect(identify.getByRole('tab')).toHaveText(['QR-код', 'IMZO', 'SMS']);

  // «Изменить» keeps what was typed — one wrong digit must not cost the whole
  // value — and each search type keeps its own.
  await identify.getByRole('button', { name: 'Изменить' }).click();
  await expect(passport).toHaveValue('A 12 345 678');
  await identify.getByRole('tab', { name: 'ИНН' }).click();
  await inn.fill('555000111');
  await identify.getByRole('tab', { name: 'Паспорт' }).click();
  await expect(passport).toHaveValue('A 12 345 678');

  // Unknown person: the card names the three registration steps before they start.
  await passport.fill('A93240902');
  await passport.press('Enter');
  await expect(identify.locator('.s-identify__result-title')).toHaveText('Профиля нет');
  await expect(identify.locator('.s-identify__plan-title')).toHaveText(['Телефон', 'Паспорт', 'Лицо']);
  const planNumbers = await identify.locator('.s-identify__plan li').evaluateAll((items) =>
    items.map((item) => getComputedStyle(item, '::before').content));
  expect(planNumbers).toEqual(['counter(plan)', 'counter(plan)', 'counter(plan)']);
  await identify.getByRole('button', { name: 'Начать регистрацию' }).click();
  await expect(page).toHaveURL(/#\/enroll/);

  const gate = page.locator('.s-enroll__gate:visible');
  await confirmPhone(gate, '905550001');
  await scanPassport(page);
  await page.locator('.s-enroll__foot .btn--primary').click();

  // Face step: a mismatch offers a retry; only after the second one may the
  // operator compare the face with the passport photo by eye.
  const register = gate.getByRole('button', { name: 'Зарегистрировать' });
  const manual = gate.getByRole('button', { name: 'Сверить вручную' });
  await expect(gate.getByRole('heading', { name: 'Сверка не завершена' })).toBeVisible({ timeout: 5000 });
  await expect(gate.locator('.facescan--error')).toBeVisible();
  // The main button becomes the retry: nothing can be registered yet.
  await expect(register).toHaveCount(0);
  await expect(manual).toBeHidden();
  await gate.getByRole('button', { name: 'Сверить ещё раз' }).click();
  await expect(manual).toBeVisible({ timeout: 5000 });
  await manual.click();
  await expect(register).toBeEnabled();
  await register.click();
  const dialog = page.locator('.ekh-dialog-backdrop .ekh-dialog[role="dialog"]');
  await expect(dialog.locator('label.check')).toContainText('Данные и лицо гражданина сверены');
  await expect(dialog.locator('.def__row').last()).toContainText('сверено оператором вручную');
});

test('TSON registration runs phone, passport, face and keeps its attestation above the actions', async ({ page }) => {
  await page.goto('/tson/?lang=ru&theme=light&dev=1');

  // The built-in demo panel drives only legal state-machine events and lets
  // this test reach the deep registration screen without faking app internals.
  const demo = page.locator('.demo');
  await expect(demo).toBeAttached();
  await page.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { key: '`', bubbles: true })));
  await demo.getByRole('button', { name: 'MFA пройдена', exact: true }).click();
  await demo.getByRole('button', { name: 'Привязка ок', exact: true }).click();
  await demo.getByRole('button', { name: 'Начать приём', exact: true }).click();
  await demo.getByRole('button', { name: 'Гражданина нет в eKhizmat', exact: true }).click();
  await expect(page).toHaveURL(/#\/enroll/);
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();

  // Step 1 · phone. An incomplete number is refused; only a confirmed code
  // moves the stepper on.
  const stepper = page.locator('.s-enroll__stepper');
  const gate = page.locator('.s-enroll__gate:visible');
  await expect(stepper.locator('[aria-current="step"]')).toContainText('Телефон');
  await expect(page.locator('.s-enroll__foot')).toBeHidden();
  await expect(gate.locator('.field__prefix')).toHaveText('+992');
  await gate.getByLabel('Номер телефона').fill('90555');
  await gate.getByRole('button', { name: 'Отправить код' }).click();
  await expect(gate.locator('.field__error')).toContainText('9 цифр');
  await confirmPhone(gate, '905550001');
  await expect(stepper.locator('[aria-current="step"]')).toContainText('Паспорт');
  await expect(stepper.locator('.step--done')).toHaveCount(1);

  // Step 2 · passport. Before the first scan there is only the scanner; the
  // form with its action bar opens once there is something to check.
  await expect(gate.locator('.scanner[data-state="empty"]')).toBeVisible();
  await expect(page.locator('[name="full"]')).toBeHidden();
  await expect(page.locator('.s-enroll__foot')).toBeHidden();
  await scanPassport(page);

  const actionBar = page.locator('.s-enroll__foot');
  await expect(actionBar).toBeVisible();
  const actionBarGeometry = await actionBar.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      position: style.position,
      borderTopStyle: style.borderTopStyle,
      borderTopWidth: style.borderTopWidth,
      bottomGap: innerHeight - rect.bottom,
      leftGap: rect.left,
      rightGap: innerWidth - rect.right,
    };
  });
  expect(actionBarGeometry.position).toBe('fixed');
  expect(actionBarGeometry.borderTopStyle).toBe('solid');
  expect(actionBarGeometry.borderTopWidth).toBe('1px');
  expect(Math.abs(actionBarGeometry.bottomGap)).toBeLessThanOrEqual(1);
  expect(Math.abs(actionBarGeometry.leftGap)).toBeLessThanOrEqual(1);
  expect(Math.abs(actionBarGeometry.rightGap)).toBeLessThanOrEqual(1);

  const screen = page.locator('#screen');
  await screen.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  const scrolledBottomGap = await actionBar.evaluate((element) =>
    innerHeight - element.getBoundingClientRect().bottom,
  );
  expect(Math.abs(scrolledBottomGap)).toBeLessThanOrEqual(1);
  await screen.evaluate((element) => { element.scrollTop = 0; });

  // One coloured mark, neutral words (§3 Workstation status colour).
  const warningBanner = page.locator('.s-enroll__banner .banner--warn');
  await expect(warningBanner).toBeVisible();
  const warningColors = await warningBanner.evaluate((element) => ({
    text: getComputedStyle(element).color,
    icon: getComputedStyle(element.querySelector('.icon')).color,
  }));
  expect(warningColors.icon).not.toBe(warningColors.text);

  // Step 3 · face. The match against the passport photo starts by itself and
  // is the only way to the registry write.
  await page.locator('.s-enroll__foot .btn--primary').click();
  await expect(stepper.locator('[aria-current="step"]')).toContainText('Лицо');
  await expect(page.locator('.s-enroll__foot')).toBeHidden();
  const register = gate.getByRole('button', { name: 'Зарегистрировать' });
  await expect(register).toBeDisabled();
  await expect(gate.locator('.facescan')).toHaveClass(/facescan--success/, { timeout: 5000 });
  await expect(register).toBeEnabled();
  await register.click();

  const dialog = page.locator('.ekh-dialog-backdrop .ekh-dialog[role="dialog"]');
  await expect(dialog).toBeVisible();
  const geometry = await dialog.evaluate((modal) => {
    const label = modal.querySelector('label.check').getBoundingClientRect();
    const body = modal.querySelector('.modal__body').getBoundingClientRect();
    const foot = modal.querySelector('.modal__foot').getBoundingClientRect();
    return {
      labelWidth: label.width,
      labelRight: label.right,
      labelBottom: label.bottom,
      bodyRight: body.right,
      footTop: foot.top,
      modalAlign: getComputedStyle(modal).textAlign,
      titleAlign: getComputedStyle(modal.querySelector('.modal__title')).textAlign,
      keyAlign: getComputedStyle(modal.querySelector('.def__key')).textAlign,
      valueAlign: getComputedStyle(modal.querySelector('.def__val')).textAlign,
      scroll: modal.scrollHeight - modal.clientHeight,
      actions: Array.from(modal.querySelectorAll('.modal__foot .btn')).map((button) => {
        const rect = button.getBoundingClientRect();
        return { top: rect.top, height: rect.height, width: rect.width };
      }),
    };
  });
  // Read aloud and signed in one look: nothing is under the fold at 1280 × 720.
  expect(geometry.scroll).toBe(0);
  expect(geometry.labelWidth).toBeGreaterThan(200);
  expect(geometry.labelRight).toBeLessThanOrEqual(geometry.bodyRight + 1);
  expect(geometry.labelBottom).toBeLessThanOrEqual(geometry.footTop);
  // `start` and `left` are the same axis in an LTR document. The dialog no
  // longer hard-codes `left`: it inherits the document default now that the
  // card is the shared .ekh-dialog rather than an app-local copy of .modal.
  const leftish = ['left', 'start'];
  expect(leftish).toContain(geometry.modalAlign);
  expect(leftish).toContain(geometry.titleAlign);
  expect(leftish).toContain(geometry.keyAlign);
  expect(leftish).toContain(geometry.valueAlign);
  expect(Math.abs(geometry.actions[0].top - geometry.actions[1].top)).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.actions[0].height - geometry.actions[1].height)).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.actions[0].width - geometry.actions[1].width)).toBeLessThanOrEqual(1);
});

test('Admin service draft moves through review and publication under separate roles', async ({ page }) => {
  await page.goto('/admin/?lang=ru&login=editor.demo');
  await page.locator('[data-op=new][data-key=service]').click();
  await page.locator('[name=name]').fill('Заявление о смене имени');
  await page.locator('[name=description]').fill('Обработка заявления в ведомстве');
  await page.locator('[data-op=create]').click();
  await page.locator('[data-op=submit]').click();
  await expect(page.getByRole('dialog')).toContainText('На согласовании');
  await page.keyboard.press('Escape');
  for (const [role,action] of [['approver','approve'],['publisher','publish']]) {
    await page.locator('[data-lc-role]').selectOption(role);
    await page.getByRole('button', { name: /Заявление о смене имени/ }).click();
    await page.locator('[data-op='+action+']').click();
    if (action === 'publish') await page.locator('[data-op=confirm]').click();
    await expect(page.locator('.dash-dialog [role=status]')).toContainText(action === 'approve' ? 'Согласовано' : 'Опубликовано');
    await page.keyboard.press('Escape');
  }
  await page.locator('[data-lc-role]').selectOption('admin');
  await expect(page.locator('[data-metric-status=total] .big')).toHaveText('39');
  await expect(page.locator('[data-metric-status=published] .big')).toHaveText('25');
});
