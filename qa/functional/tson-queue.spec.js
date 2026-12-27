import { test, expect } from '@playwright/test';

/* ЦОН · электронная очередь на главной смены (design-guide §3 «Workstation
   queue»). Очередь → вызов → приём → завершение → снова очередь, а также
   неявка, перевод, недоступный перевод и состояния очереди. Набор кнопок и
   причины недоступности присылает сервер очереди (mock/api.js → queue). */

async function signIn(page) {
  await page.goto('/tson/?lang=ru&theme=light&dev=1');
  await page.locator('input[type="password"]').fill('demo');
  await page.locator('[data-act="login-next"]').click();
  const cells = page.locator('.otp__cell');
  for (let index = 0; index < 6; index += 1) await cells.nth(index).fill(String(index + 1));
  await expect(page.locator('.s-queue [role="option"]').first()).toBeVisible();
}

const openDemo = page => page.evaluate(() =>
  dispatchEvent(new KeyboardEvent('keydown', { key: '`', bubbles: true })));

async function reasonOf(page, button) {
  const id = await button.getAttribute('aria-describedby');
  expect(id).toBeTruthy();
  return page.locator(`#${id}`);
}

test('TSON queue: a called ticket carries the reception from the queue to its result', async ({ page }) => {
  await signIn(page);
  const queue = page.locator('.s-queue');
  const win = page.locator('.s-window');

  const brand = await page.locator('.topbar__brand').boundingBox();
  const menu = await page.locator('#topbar > :last-child').boundingBox();
  const work = await page.locator('.s-idle__work').boundingBox();
  expect(brand.x).toBeCloseTo(work.x, 0);
  expect(menu.x + menu.width).toBeCloseTo(work.x + work.width, 0);

  const checkQueueLayout = async () => {
    const header = await queue.locator('.s-queue__head').boundingBox();
    const table = await queue.locator('.s-queue__body.panel').boundingBox();
    const panel = await win.boundingBox();
    expect(header.y + header.height).toBeLessThan(table.y);
    expect(panel.y + panel.height).toBeCloseTo(table.y + table.height, 0);
  };
  await checkQueueLayout();

  // Ticket, service, status, wait and window — nothing about the person.
  await expect(queue.locator('.s-queue__cols span')).toHaveText(['Талон', 'Услуга', 'Статус', 'Ожидание', 'Окно']);
  await expect(queue.locator('[role="option"]')).toHaveCount(13);
  await expect(queue.locator('.s-queue__now')).toHaveText(/^12 ожидают · в среднем \d+ мин$/);
  const columns = await queue.evaluate((element) => [...element.querySelectorAll('.s-queue__cols, .s-queue__row')]
    .map((node) => getComputedStyle(node).gridTemplateColumns));
  expect(new Set(columns).size).toBe(1);
  await expect(queue.locator('[data-ticket="t-B014"] .status-icon')).toHaveAttribute('aria-label', 'Вызван к окну 6');

  // The server suggests the next ticket for this window: the one transferred to it.
  await expect(queue.locator('[aria-selected="true"]')).toHaveAttribute('data-ticket', 't-A028');
  await expect(win.locator('.s-window__no')).toHaveText('A028');
  await expect(win.locator('.s-window__state')).toHaveText('Переведён к вам из окна 3');

  // A ticket this window cannot call keeps its button and says why.
  await queue.locator('[data-ticket="t-B015"]').click();
  const call = win.locator('[data-action="call"]');
  await expect(call).toHaveAttribute('aria-disabled', 'true');
  await expect(await reasonOf(page, call)).toHaveText('Зону «Регистрация» ведут окна 5, 6, 7, 8');

  // The queue is a listbox: arrows move the choice, the window follows it.
  await queue.locator('[data-ticket="t-B015"]').focus();
  await page.keyboard.press('ArrowUp');
  await expect(queue.locator('[aria-selected="true"]')).toHaveAttribute('data-ticket', 't-A028');
  await expect(queue.locator('[data-ticket="t-A028"]')).toBeFocused();
  await expect(call).not.toHaveAttribute('aria-disabled', 'true');

  // Called: the window offers exactly the set the server sent, primary first.
  await call.click();
  await expect(win.locator('.visit-actions__btn')).toHaveText([/^Начать приём/, 'Повторить вызов', 'Неявка', 'Перевести в другое окно']);
  await expect(win.locator('.visit-actions__btn').first()).toHaveClass(/btn--primary/);
  await checkQueueLayout();
  const calledTable = await queue.locator('.s-queue__body').boundingBox();
  expect(calledTable.height).toBeCloseTo((await win.boundingBox()).height, 0);
  const list = await queue.locator('.s-queue__list').boundingBox();
  expect(list.y + list.height).toBeCloseTo(calledTable.y + calledTable.height - 1, 0);
  const sizes = await win.locator('.visit-actions__btn').evaluateAll(buttons =>
    buttons.map(button => [button.offsetWidth, button.offsetHeight, getComputedStyle(button).fontWeight]));
  const width = await win.locator('.s-window__ticket').evaluate(card => card.offsetWidth);
  // A low window keeps the main button's size and tightens the other three.
  expect(sizes).toEqual([44, 36, 36, 36].map(height => [width, height, '600']));
  await expect(win.locator('[data-action="noShow"]')).toHaveAttribute('aria-disabled', 'true');
  await expect(win.locator('.visit-actions__reason')).toHaveText(['Неявку можно отметить после повторного вызова']);
  await expect(page.locator('#live')).toHaveText('Талон A028 вызван к окну 1');
  // While the window has its ticket the queue is an overview, not a choice.
  await expect(queue.locator('[role="list"]')).toBeVisible();
  await expect(queue.locator('[role="option"]')).toHaveCount(0);

  // «Начать приём» (F2) belongs to this ticket: it rides in the top bar from
  // identification through consent…
  await page.keyboard.press('F2');
  await expect(page).toHaveURL(/#\/identify/);
  const ticket = page.locator('.topbar');
  const steps = page.locator('.topbar__steps');
  const citizen = page.locator('.topbar__visit--open');
  await expect(steps).toBeHidden();
  await expect(citizen).toHaveCount(0);
  await expect(ticket.locator('.topbar__no')).toHaveText('Талон A028');
  await expect(ticket.locator('.topbar__svc')).toHaveText('Замена паспорта');
  await openDemo(page);
  const demo = page.locator('.demo');
  await demo.getByRole('button', { name: 'Идентифицирован (push)', exact: true }).click();
  await expect(page).toHaveURL(/#\/consent/);
  await expect(ticket.locator('.topbar__no')).toHaveText('Талон A028');
  await demo.getByRole('button', { name: 'Подтвердить согласие', exact: true }).click();
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();

  // …into the session: ticket, masked citizen, steps, time and the way out
  // share the one bar, and nothing is stacked under it.
  await expect(page).toHaveURL(/#\/session\/catalog/);
  await expect(steps).toBeVisible();
  await expect(ticket.locator('.topbar__no')).toHaveText('Талон A028');
  await expect(citizen.locator('.topbar__who')).toHaveText('К***а А.');
  const rows = await page.evaluate(() => {
    const bar = document.querySelector('.topbar').getBoundingClientRect();
    const inside = ['.topbar__visit', '.topbar__steps', '.topbar__timer', '.topbar__finish'].map(one => {
      const box = document.querySelector(one).getBoundingClientRect();
      return box.top >= bar.top && box.bottom <= bar.bottom;
    });
    return { inside, screen: document.querySelector('#screen').getBoundingClientRect().top - bar.bottom };
  });
  expect(rows).toEqual({ inside: [true, true, true, true], screen: 0 });
  // The citizen's card opens from the name and gives focus back to it.
  await citizen.click();
  await expect(page.locator('.citizen')).toContainText('Объём согласия');
  await page.keyboard.press('Escape');
  await expect(page.locator('.citizen')).toHaveCount(0);
  await expect(citizen).toBeFocused();

  // Finishing asks for the result; «Заявление принято» needs a registered application.
  await page.keyboard.press('F9');
  const dialog = page.locator('.s-finish-dialog');
  await expect(dialog.locator('.s-finish__name')).toHaveText([
    'Консультация', 'Заявление принято', 'Отказ', 'Требуется повторный визит', 'Техническая проблема',
  ]);
  await expect(dialog.locator('input[value="accepted"]')).toBeDisabled();
  await expect(dialog.locator('.s-finish__opt.is-off .s-finish__hint'))
    .toHaveText('В этом приёме заявление не зарегистрировано');
  const finish = dialog.getByRole('button', { name: 'Завершить приём' });
  await expect(finish).toHaveAttribute('aria-disabled', 'true');
  await expect(await reasonOf(page, finish)).toHaveText('Выберите результат');
  // The whole decision fits the 1280 × 720 workstation without scrolling the dialog.
  expect(await dialog.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThanOrEqual(1);
  await dialog.getByText('Консультация', { exact: true }).click();
  await expect(finish).not.toHaveAttribute('aria-disabled', 'true');
  await finish.click();

  // Back to the queue: the ticket is closed, the next one is suggested.
  await expect(page).toHaveURL(/#\/idle/);
  await expect(page.locator('#toasts')).toContainText('Приём A028 завершён');
  await expect(page.locator('#toasts')).toContainText('Консультация');
  await expect(steps).toBeHidden();
  await expect(queue.locator('[data-ticket="t-A028"]')).toHaveCount(0);
  await expect(queue.locator('[aria-selected="true"]')).toHaveAttribute('data-ticket', 't-A027');
});

test('TSON queue: no-show, transfer, an unavailable transfer and the queue states', async ({ page }) => {
  await signIn(page);
  const queue = page.locator('.s-queue');
  const win = page.locator('.s-window');

  // No-show only after a repeat call, and only with a confirmation.
  await win.locator('[data-action="call"]').click();
  await win.locator('[data-action="recall"]').click();
  await expect(win.locator('.s-window__state')).toHaveText(/^Повторный вызов в \d\d:\d\d · 2 из 3$/);
  const noShow = win.locator('[data-action="noShow"]');
  await expect(noShow).not.toHaveAttribute('aria-disabled', 'true');
  await noShow.click();
  const confirm = page.locator('.ekh-dialog');
  await expect(confirm).toHaveCSS('padding-top', '24px');
  await expect(confirm.locator('.modal__title')).toHaveText('Отметить неявку A028?');
  await confirm.getByRole('button', { name: 'Неявка' }).click();
  await expect(page.locator('#toasts')).toContainText('Талон A028 снят с очереди');
  await expect(queue.locator('[data-ticket="t-A028"]')).toHaveCount(0);
  await expect(queue.locator('[aria-selected="true"]')).toHaveAttribute('data-ticket', 't-A027');

  // Transfer: the centre's windows as tiles; unavailable ones stay with a reason;
  // the confirming button names the target.
  await win.locator('[data-action="call"]').click();
  await win.locator('[data-action="transfer"]').click();
  const dialog = page.locator('.s-transfer-dialog');
  await expect(dialog.locator('.s-transfer__win')).toHaveCount(9);
  await expect(dialog.locator('.s-transfer__win', { hasText: 'Окно 9' })).toContainText('Перерыв');
  await expect(dialog.locator('.s-transfer__win', { hasText: 'Окно 10' })).toContainText('Закрыто');
  await expect(dialog.locator('.s-transfer__win', { hasText: 'Окно 5' })).toContainText('Другая зона');
  const send = dialog.locator('.modal__foot .btn--primary');
  await expect(send).toHaveText('Перевести');
  await expect(send).toHaveAttribute('aria-disabled', 'true');
  await expect(await reasonOf(page, send)).toHaveText('Выберите окно');
  await dialog.locator('input[value="4"]').check();
  await expect(send).toHaveText('Перевести в окно 4');
  await send.click();
  await expect(page.locator('#toasts')).toContainText('Талон A027 переведён в окно 4');
  const moved = queue.locator('[data-ticket="t-A027"]');
  await expect(moved.locator('.status-icon')).toHaveAttribute('aria-label', 'Переведён в окно 4');
  await expect(moved.locator('.s-queue__cell').last()).toHaveText('4');

  // A consultation ticket has nowhere to go: the zone's other window is on a break.
  await queue.locator('[data-ticket="t-C009"]').click();
  await win.locator('[data-action="call"]').click();
  const transfer = win.locator('[data-action="transfer"]');
  await expect(transfer).toHaveAttribute('aria-disabled', 'true');
  await expect(await reasonOf(page, transfer))
    .toHaveText('Перевести некуда: зону «Консультации» сейчас не ведёт ни одно открытое окно');

  // Queue states come from the server: unavailable (with retry), loading, empty.
  await openDemo(page);
  const demo = page.locator('.demo');
  await demo.getByRole('link', { name: 'Сервис очереди не отвечает' }).click();
  await expect(queue.locator('.s-queue__state')).toContainText('Очередь не загрузилась');
  await expect(queue.getByRole('button', { name: 'Повторить запрос' })).toBeVisible();
  await expect(queue.locator('.s-queue__state')).toHaveCSS('row-gap', '4px');
  const retry = queue.locator('.s-queue__retry');
  await expect(retry).toHaveCSS('width', '240px');
  await expect(retry).toHaveCSS('height', '44px');
  await expect(retry).toHaveCSS('font-weight', '600');
  await demo.getByRole('link', { name: 'Очередь загружается' }).click();
  await expect(queue.locator('.s-queue__row--skel')).toHaveCount(6);
  await demo.getByRole('link', { name: 'Очередь пуста' }).click();
  await expect(queue.locator('.s-queue__state')).toContainText('Очередь пуста');
  await expect(queue.locator('.s-queue__now')).toHaveText('');
  // The called ticket stays with its window — the person is still at the desk.
  await expect(win.locator('.s-window__no')).toHaveText('C009');
  await demo.getByRole('link', { name: 'Очередь и окно' }).click();
  await expect(queue.locator('[role="list"] .s-queue__row').first()).toBeVisible();
});

test('TSON queue: the head of center counts the same queue the operator works', async ({ page }) => {
  await signIn(page);
  const operatorNow = page.locator('.s-queue__now');
  const cards = page.locator('.queue-card');
  const centerNow = page.locator('.dashboard-queue-head .small');
  const switchRole = async (name, url) => {
    await page.getByRole('button', { name: /меню оператора/i }).click();
    await page.getByRole('menuitemradio', { name }).click();
    await expect(page).toHaveURL(url);
  };

  await expect(operatorNow).toHaveText(/^12 ожидают · в среднем \d+ мин$/);
  await switchRole(/Руководитель отделения/, /#\/dashboard-center/);
  // One queue, two screens: the zones sum to what the operator sees waiting.
  await expect(cards.locator('.queue-card__name')).toHaveText(['Документы', 'Регистрация', 'Консультации']);
  await expect(cards.locator('strong')).toHaveText(['6', '4', '2']);
  // The unit keeps a non-breaking space (fmtMinutes), hence \s.
  await expect(centerNow).toHaveText(/^12 ожидают · ожидание в среднем \d+\sмин$/);

  // The operator calls a ticket from the documents zone…
  await switchRole(/^Оператор/, /#\/idle/);
  await page.locator('.s-window [data-action="call"]').click();
  await expect(page.locator('.s-window [data-action="start"]')).toBeVisible();
  await expect(operatorNow).toHaveText(/^11 ожидают/);

  // …and the head of center sees one fewer waiting there.
  await switchRole(/Руководитель отделения/, /#\/dashboard-center/);
  await expect(cards.locator('strong')).toHaveText(['5', '4', '2']);
  await expect(centerNow).toHaveText(/^11 ожидают/);

  // A new ticket from the kiosk reaches the open dashboard without a reload.
  await openDemo(page);
  await page.locator('.demo').getByRole('button', { name: 'Новый талон', exact: true }).click();
  await expect(centerNow).toHaveText(/^12 ожидают/);
});

test('TSON shift: first visit, no applications and no matches are different states', async ({ page }) => {
  await signIn(page);
  await openDemo(page);
  const demo = page.locator('.demo');
  await demo.getByRole('link', { name: 'Приёмов ещё не было', exact: true }).click();
  await demo.getByRole('link', { name: 'Очередь пуста', exact: true }).click();
  await expect(page.getByText('Приёмов пока не было')).toBeVisible();
  await expect(page.locator('.s-idle__kpi')).toHaveCount(0);
  await expect(page.locator('.s-queue__state')).toContainText('Очередь пуста');
  await expect(page.locator('[data-action=call]')).toHaveCount(0);
  await demo.getByRole('button', { name: 'Новый талон', exact: true }).click();
  await demo.getByRole('link', { name: 'Приёмы были, заявлений нет', exact: true }).click();
  await demo.getByRole('button', { name: 'Закрыть', exact: true }).click();
  await expect(page.locator('.s-idle__kpi').first()).toBeVisible();
  await expect(page.locator('.s-idle__recent')).toContainText('Заявлений пока нет');
  await page.selectOption('#desk-zone', 'registration');
  await expect(page.locator('.s-queue__state')).toContainText('В этой зоне никто не ждёт');
  await page.locator('.s-queue__retry').click();
  await expect(page.locator('[role=option][aria-selected=true]')).toBeVisible();
});

test('TSON paid service: consent, review, lock, payment and a return for handover', async ({ page }) => {
  test.setTimeout(75000);
  await signIn(page);
  const click = selector => page.locator(selector).click();
  const grant = async request => {
    await expect(page).toHaveURL(/#\/choose/);
    await expect(page.locator('.topbar__visit--open')).toHaveCount(0);
    await expect(page.locator('.topbar__no')).toHaveText('Талон A028');
    await click(request);
    await expect(page.locator('.s-consent__head [role=timer]')).toBeVisible();
    await expect(page.locator('.s-consent__scopes li')).toHaveCount(3);
    await expect(page.locator('.s-consent__note')).toContainText('на время приёма');
    const demo = page.locator('.s-consent__demo');
    await expect(demo.locator('span')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(demo.locator('button')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await demo.locator('button').click();
  };
  await click('[data-action=call]');
  await click('[data-action=start]');
  await click('#identify-by-inn');
  await page.locator('.field--lookup input').fill('123456789');
  await click('.s-identify__form .btn--primary');
  await click('#identify-tab-otp');
  await click('.s-identify__body .btn--primary');
  const code = page.locator('.s-identify__code');
  await expect(code.locator('.otp')).toBeVisible();
  const edges = await code.evaluate(el => ['.otp', '.btn--primary'].map(selector => {
    const { left, right } = el.querySelector(selector).getBoundingClientRect();
    return [left, right];
  }));
  expect(edges[0]).toEqual(edges[1]);
  await page.locator('.otp__cell').first().pressSequentially('123456');
  // The citizen chose the service at the kiosk: after sign-in it stands alone.
  const service = page.locator('.s-service');
  await expect(service.getByRole('heading', { level: 1 })).toHaveText('Замена паспорта');
  await expect(service.locator('.s-service__list li')).toHaveText([
    'Прежний паспорт', 'Фотография 3.5×4.5',
    'Профиль (ФИО, дата рождения, телефон)', 'Документы, удостоверяющие личность', 'Адрес регистрации',
  ]);
  await expect(service.locator('.btn')).toHaveText(['Запросить согласие', 'Отменить приём']);
  await expect(page.locator('.s-catalog')).toHaveCount(0);
  await grant('.s-service .btn--primary');
  const name = page.locator('.s-form [name=full]');
  await expect(name).toHaveValue(/\S/);
  // Registry values are text until the pencil turns one back into a field.
  await expect(name).toHaveAttribute('readonly', '');
  await expect(page.locator('.s-form__form .src')).toHaveCount(1);
  await page.getByRole('button', { name: 'изменить: Телефон' }).click();
  await expect(page.locator('.s-form [name=phone]')).toBeFocused();
  await expect(page.locator('.s-form [name=phone]')).not.toHaveAttribute('readonly', '');
  // The citizen's data waits beside the form, one section open at a time.
  const sections = page.locator('.s-scopes__row');
  await expect(sections).toHaveCount(6);
  await expect(page.locator('.s-data__pane')).toHaveCount(0);
  await sections.filter({ hasText: 'Профиль' }).click();
  await expect(page.locator('[data-scope=profile] .def__row').first()).toBeVisible();
  await sections.filter({ hasText: 'Адрес' }).click();
  await expect(page.locator('.s-data__pane')).toHaveCount(1);
  await expect(page.locator('[data-scope=address] .def__row').first()).toBeVisible();
  // The action bar stands on the bottom edge, so the form never shows under it.
  const under = await page.locator('.s-form__foot').evaluate(el => innerHeight - el.getBoundingClientRect().bottom);
  expect(under).toBe(0);
  const fullName = await name.inputValue();
  const comment = page.locator('.s-form textarea');
  await comment.fill('Уточнить адрес');
  await click('.topbar__visit--open');
  await click('.citizen .btn');
  await click('.s-data__head .btn');
  await expect(comment).toHaveValue('Уточнить адрес');
  const next = '.s-form__foot .btn--primary';
  const review = '.s-docs__foot .btn--primary';
  await click(next);
  await expect(page.locator(review)).toBeDisabled();
  const glass = page.locator('.s-docs__stage .scanner');
  await expect(glass).toHaveAttribute('data-state', 'empty');
  await click('.s-docs__stage .btn--primary');
  await expect(glass).toHaveAttribute('data-state', 'scanning');
  await expect(glass).toHaveAttribute('data-state', 'shot');
  // The next document lies down on the same glass.
  await page.locator('.s-docs__item').nth(1).click();
  await expect(glass).toHaveAttribute('data-state', 'empty');
  await click('.s-docs__stage .btn--primary');
  await expect(glass).toHaveAttribute('data-state', 'shot');
  await click(review);
  await expect(page.locator('.s-review')).toContainText(fullName);
  await expect(page.locator('.s-review')).toContainText('Уточнить адрес');
  await expect(page.locator('.s-review .btn--primary')).toBeDisabled();
  await page.keyboard.press('Control+l');
  await expect(page.locator('.s-locked')).toBeVisible();
  await expect(page.locator('.s-review')).toHaveCount(0);
  await page.locator('.s-locked [type=password]').fill('demo');
  await click('.s-locked .btn--primary');
  await click(review);
  await click('.s-review .btn--ghost');
  await expect(name).toHaveValue(fullName);
  await click(next);
  await click(review);
  await click('.s-review input');
  await click('.s-review .btn--primary');
  const payment = page.locator('.s-result__payment');
  await expect(payment.locator('.qr__code svg')).toBeVisible();
  await expect(payment.locator('.demo-row')).toContainText('Деньги не списываются');
  await click('.s-result__payment .btn--ghost');
  await click('.s-result__body .btn--ghost');
  await expect(page.locator('.doc-thumb')).toBeVisible();
  await page.locator('.s-result__foot').getByRole('button', { name: 'Оформить ещё одну услугу' }).click();
  // «Another service» is a deliberate change, so the full catalogue opens.
  const search = page.locator('.s-catalog input').first();
  await search.fill('паспорт');
  await expect(page.locator('.srv-row').first()).toBeVisible();
  await search.clear();
  await grant('.s-catalog__ticket .btn');
  await click('.s-form__prior');
  await click('.s-result__actions .btn--primary');
  await page.keyboard.press('F9');
  await expect(page.locator('.s-finish-dialog')).toContainText('Результат выдан');
});

test('TSON shift: IMZO registration starts from the home and needs no ticket', async ({ page }) => {
  test.setTimeout(60000);
  await signIn(page);
  const register = page.locator('.s-idle__head').getByRole('button', { name: 'Зарегистрировать в IMZO' });
  const gate = page.locator('.s-enroll__gate:visible');
  const confirmPhone = async phone => {
    await gate.getByLabel('Номер телефона').fill(phone);
    await gate.getByRole('button', { name: 'Отправить код' }).click();
    await gate.locator('.otp__cell').first().pressSequentially('123456');
  };

  // No visit is open, so nothing on the way speaks of one.
  await register.click();
  await expect(page).toHaveURL(/#\/enroll/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Регистрация в IMZO');
  await expect(page.locator('.topbar__no')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Отменить приём' })).toHaveCount(0);

  // A number that already owns a profile ends here, not in someone's reception.
  await confirmPhone('901234567');
  await expect(gate.locator('.s-enroll__note')).toContainText('уже есть профиль в IMZO');
  await gate.getByRole('button', { name: 'На главную' }).click();
  await expect(page).toHaveURL(/#\/idle/);

  await register.click();
  await confirmPhone('905550001');
  const scan = page.getByRole('button', { name: 'Сканировать разворот' });
  await scan.click();
  await expect(page.locator('[name="full"]')).not.toHaveValue('');
  await page.locator('.s-enroll__page').nth(1).click();
  await scan.click();
  await expect(page.locator('[name="address"]')).not.toHaveValue('');
  await page.locator('.s-enroll__foot .btn--primary').click();
  const submit = gate.getByRole('button', { name: 'Зарегистрировать' });
  await expect(submit).toBeEnabled({ timeout: 5000 });
  await submit.click();
  const dialog = page.locator('.s-enroll-confirm');
  await dialog.locator('.check__input').check();
  await dialog.locator('.btn--primary').click();

  // Back on the shift with the result said once; the queue is where it was.
  await expect(page).toHaveURL(/#\/idle/);
  await expect(page.locator('.ekh-toast')).toContainText('Гражданин зарегистрирован');
  await expect(page.locator('.topbar__no')).toHaveCount(0);
  await expect(page.locator('[data-action=call]')).toBeEnabled();
});

test('TSON service step: an unavailable ticket service leads to the catalogue', async ({ page }) => {
  await page.goto('/tson/?state=choose-off&lang=ru&theme=light');
  const service = page.locator('.s-service');
  await expect(service.locator('.banner--warn')).toContainText('Сервис ведомства не отвечает');
  await expect(service.getByRole('button', { name: 'Запросить согласие' })).toHaveCount(0);
  await service.getByRole('button', { name: 'Выбрать другую услугу' }).click();
  await expect(page.locator('.s-catalog__cats')).toBeVisible();
  await expect(page.locator('.s-catalog__ticket')).toHaveCount(0);
  await expect(service).toHaveCount(0);
});

test('TSON demo: every wait for the citizen can be answered on the screen', async ({ page }) => {
  test.setTimeout(60000);
  await signIn(page);
  const answer = page.locator('.demo-row .btn');
  await page.locator('[data-action=call]').click();
  await page.locator('[data-action=start]').click();
  const find = async () => {
    await page.locator('#identify-by-inn').click();
    await page.locator('.field--lookup input').fill('123456789');
    await page.locator('.s-identify__form .btn--primary').click();
    await expect(page.locator('.qr__code svg')).toBeVisible();
  };
  const again = async () => {
    await expect(page).toHaveURL(/#\/choose/);
    await page.getByRole('button', { name: 'Отменить приём' }).click();
    // The ticket stays at the window.
    await page.getByRole('button', { name: 'Начать приём заново' }).click();
  };

  // One press is enough from any tab, sent or not.
  for (const [tab, label] of [
    ['qr', 'Гражданин отсканировал код'],
    ['push', 'Гражданин подтвердил вход'],
    ['otp', 'Гражданин назвал код'],
  ]) {
    await find();
    await page.locator(`#identify-tab-${tab}`).click();
    await expect(answer).toHaveText(label);
    await answer.click();
    await again();
  }

  // The camera needs no help: it matches, shows the check mark and moves on.
  await find();
  await page.getByRole('button', { name: 'Сверить лицо' }).click();
  await expect(page.locator('.facescan--success')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('.facescan__caption')).toHaveText('Лицо совпало с профилем');
  await expect(page).toHaveURL(/#\/choose/);
  await page.locator('.s-service .btn--primary').click();
  await expect(answer).toHaveText('Гражданин дал согласие');
  await answer.click();

  // Access the service did not ask for.
  await page.locator('.s-scopes__row').filter({ hasText: 'Доходы' }).click();
  await page.locator('.ekh-dialog .btn--primary').click();
  await expect(answer).not.toBeFocused();
  await answer.click();
  await expect(page.locator('[data-scope=income] .def__row').first()).toBeVisible();
});
