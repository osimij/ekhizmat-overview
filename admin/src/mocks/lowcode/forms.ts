// Figma 122:2 — Реестр форм. Rows 1–20 are verbatim from the capture ("Всего: 26");
// rows 21–26 (page 2) are invented to exercise the review / approved / archived states.

export type FormStatus = 'draft' | 'inReview' | 'approved' | 'published' | 'archived';

export type FormListItem = {
  id: string;
  title: string | null;
  formRef?: string;
  currentVersion: number | null;
  /** Service that owns the form; null = shared form ("общая форма"). */
  ownerServiceId: string | null;
  updatedAt: string | null;
  status: FormStatus;
};

const shared = (id: string, title: string, version: number, updatedAt: string, status: FormStatus): FormListItem => ({
  id, title, currentVersion: version, ownerServiceId: null, updatedAt, status,
});

export const forms: FormListItem[] = [
  shared('a38f1001-63b2-457f-a0a6-d28390f78067', 'QA — проверка конструктора', 1, '2026-11-12T14:20:00', 'published'),
  shared('16d8252e-01ff-4c9d-9df5-d2e429251da4', 'Справка о наличии или отсутствии судимости', 6, '2026-11-11T16:05:00', 'published'),
  shared('f36f2b53-4066-41c4-8a27-1ea8416d1ae2', 'Талон (листовка) технического осмотра', 5, '2026-11-10T19:40:00', 'published'),
  shared('aba6ae6f-422c-4695-84c6-dfa636b61daf', 'Заключение для получения акцизных марок', 5, '2026-11-10T19:38:00', 'published'),
  shared('ce37580e-7309-441d-a463-d72abf56898e', 'Учет церемонии свадеб и траурных обрядов', 5, '2026-11-10T19:36:00', 'published'),
  shared('140fd3a5-5757-460e-945c-eefe1d10806a', 'Государственная регистрация расторжения брака (Свидетельство о росторжении брака)', 5, '2026-11-10T19:34:00', 'published'),
  shared('9f63f354-b782-4ad7-b301-12ff9c1f881b', 'Государственная регистрация смерти (Свидетельство о смерте)', 5, '2026-11-10T19:32:00', 'published'),
  shared('f8c1fb9b-90ba-4c17-8683-c1be08b77782', 'Государственная регистрация рождения (Свидетельство о рождении)', 5, '2026-11-10T19:30:00', 'published'),
  shared('c5b06c4d-779f-485c-b241-aea107f2ea5c', 'Государственная регистрация брака (Свидетельство о заключении брака)', 5, '2026-11-10T19:28:00', 'published'),
  shared('8aa6464c-15da-4662-9389-9d98a3a65da6', 'Справка налогоплательщику об отсутствии налоговой задолжности', 5, '2026-11-10T19:26:00', 'published'),
  shared('ef5aba34-c0b9-489f-b03c-d827aec75435', 'Разрешение по вывозу отходов для повторного использования', 5, '2026-11-10T19:24:00', 'published'),
  shared(
    '2d9cca12-15fe-4d58-8371-4ba14e753e1e',
    'Лицензия на деятельность по получению и реализации веществ, разрушающих озоновый слой, гидрофторуглеродов, включенных в Приложения А, В, С, Е, F Монреальского протокола и продуктов их содержащих, веществ, используемых в качестве хладагентов, являющихся легковоспламеняющимися по своему физическому и химическому составу и ядовитого действия',
    5, '2026-11-10T19:22:00', 'published',
  ),
  shared('2ebbc787-8eba-4e01-a326-b39df04d1881', 'Санитарно-эпидемиологическое заключение на ведение действия и деятельности', 5, '2026-11-10T19:20:00', 'published'),
  shared('96b96ea0-9e1e-4dd1-851b-5bcaddea47c0', 'Удостоверение доверенностей', 5, '2026-11-10T19:18:00', 'published'),
  shared('f8a0715d-ff42-4bb8-be54-cd97cc458fc6', 'Проверка конструктора 1105-113140', 1, '2026-11-05T11:31:40', 'draft'),
  shared('7d4c4a5e-deb7-4479-8a65-4b290b65fdd3', 'Проверка конструктора 1105-112955', 1, '2026-11-05T11:29:55', 'draft'),
  shared('12f05545-17de-4537-baea-cb530346f0cb', 'Проверка конструктора 1105-112759', 1, '2026-11-05T11:27:59', 'draft'),
  shared('f69e96ce-ff25-44b0-9baf-9852047cb833', 'Проверка конструктора 1105-112723', 1, '2026-11-05T11:27:23', 'draft'),
  shared('f6a8ee2a-fc74-4cb0-8766-a8a82846787b', 'Проверка конструктора 1105-104840', 1, '2026-11-05T10:48:40', 'draft'),
  {
    id: '793c41b3-0a68-4400-8dc7-ecbfe5611bbe',
    title: 'Справка с места жительства',
    currentVersion: 1,
    ownerServiceId: '4fb16e3d-9633-4f61-8f09-0b8563ed24f8',
    updatedAt: '2026-11-03T09:12:00',
    status: 'draft',
  },
  shared('b2e4c8f1-6a3d-4e57-9c1b-7f0a2d5e8b43', 'Разрешение на строительство объекта', 2, '2026-11-02T15:44:00', 'inReview'),
  shared('5c7a1e93-2b8f-4d06-a4e1-9d3c6b0f7a58', 'Выдача технических условий на подключение к электросетям', 3, '2026-11-01T12:10:00', 'approved'),
  shared('e1d9b6a4-8c2f-4a73-b5e0-3f7c1a9d2e64', 'Регистрация транспортного средства', 4, '2026-10-30T17:25:00', 'published'),
  shared('0f6b3d82-7e1a-4c95-8b2d-5a4e9c1f3b07', 'Справка о составе семьи (старая редакция)', 2, '2026-10-21T10:02:00', 'archived'),
  shared('9a3e5c71-4d8b-4f2a-b6c9-1e0d7f4a8b25', 'Заявление о выдаче дубликата свидетельства', 1, '2026-10-18T13:47:00', 'archived'),
  {
    id: '4c8f2a1e-9b5d-4e37-a0c6-8d1f3e7b2a96',
    title: null,
    currentVersion: null,
    ownerServiceId: 'a7d3f9e2-1c4b-4a68-b0e5-6f2d8c9a3b14',
    updatedAt: null,
    status: 'draft',
  },
];
