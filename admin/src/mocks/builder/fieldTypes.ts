import type { IconName } from '@/components';
import type { BuilderField, FieldOption, FieldType, LocalizedText } from './types';

/** Palette of field types (web-dev service-builder/data.ts `fieldTypes` + ru.json core.fieldTypes). */
export type FieldTypeDef = {
  type: FieldType;
  icon: IconName;
  group: 'citizen' | 'ekhizmat';
  label: string;
  description: string;
};

export const fieldTypes: FieldTypeDef[] = [
  { type: 'repeat-group', icon: 'doc', group: 'citizen', label: 'Повторяемая группа', description: 'Несколько записей с одинаковыми полями' },
  { type: 'input-table', icon: 'dots', group: 'citizen', label: 'Таблица ввода', description: 'Строки данных с настраиваемыми колонками' },
  { type: 'group', icon: 'doc', group: 'citizen', label: 'Группа', description: 'Объединение полей в раздел' },
  { type: 'columns', icon: 'dots', group: 'citizen', label: 'Колонки', description: 'Поля в нескольких колонках' },
  { type: 'tabs', icon: 'doc', group: 'citizen', label: 'Вкладки', description: 'Поля на отдельных вкладках' },
  { type: 'text', icon: 'edit', group: 'citizen', label: 'Текст', description: 'одна строка: имя, номер, пояснение' },
  { type: 'textarea', icon: 'doc', group: 'citizen', label: 'Длинный текст', description: 'несколько строк: комментарий, заявление' },
  { type: 'number', icon: 'edit', group: 'citizen', label: 'Число', description: 'Числовое значение с минимальной и максимальной границей' },
  { type: 'email', icon: 'edit', group: 'citizen', label: 'Электронная почта', description: 'Адрес электронной почты с проверкой формата' },
  { type: 'phone', icon: 'edit', group: 'citizen', label: 'Телефон', description: 'Номер телефона с настраиваемой маской' },
  { type: 'time', icon: 'calendar', group: 'citizen', label: 'Время', description: 'Время без даты' },
  { type: 'multi-select', icon: 'chev-d', group: 'citizen', label: 'Множественный выбор', description: 'Несколько вариантов из выпадающего списка' },
  { type: 'checkboxes', icon: 'check', group: 'citizen', label: 'Группа флажков', description: 'Несколько вариантов с отдельными флажками' },
  { type: 'static-text', icon: 'doc', group: 'citizen', label: 'Текстовый блок', description: 'Заголовок, пояснение или предупреждение без ввода данных.' },
  { type: 'divider', icon: 'dots', group: 'citizen', label: 'Разделитель', description: 'Линия или отступ между блоками формы.' },
  { type: 'select', icon: 'chev-d', group: 'citizen', label: 'Список выбора', description: 'выбор из раскрывающегося списка' },
  { type: 'conditional-select', icon: 'filter', group: 'citizen', label: 'Список с условными полями', description: 'поле ввода для выбранного варианта' },
  { type: 'segment', icon: 'filter', group: 'citizen', label: 'Сегментированный выбор', description: '2–4 варианта рядом' },
  { type: 'date', icon: 'calendar', group: 'citizen', label: 'Дата и время', description: 'календарь или выбор времени' },
  { type: 'file', icon: 'upload', group: 'citizen', label: 'Загрузка файла', description: 'PDF, JPG — до 10 МБ' },
  { type: 'address', icon: 'pin', group: 'citizen', label: 'Адрес', description: 'адрес с данными реестра' },
  { type: 'source', icon: 'shield', group: 'ekhizmat', label: 'Данные реестра', description: 'предзаполнение · принцип «один раз»' },
  { type: 'consent', icon: 'check', group: 'ekhizmat', label: 'Подтверждение / согласие', description: 'флажок подтверждения гражданина' },
  { type: 'fragment', icon: 'doc', group: 'ekhizmat', label: 'Готовый фрагмент', description: 'управляемый набор полей' },
];

export function fieldTypeDef(type: FieldType): FieldTypeDef {
  return fieldTypes.find((t) => t.type === type) ?? fieldTypes.find((t) => t.type === 'text')!;
}

/** Types without "обязательно / необязательно" (static blocks, layouts, registry data). */
export const metaLessTypes: FieldType[] = ['source', 'static-text', 'divider', 'group', 'columns', 'tabs'];
export const choiceTypes: FieldType[] = ['select', 'multi-select', 'checkboxes', 'conditional-select', 'segment'];
export const placeholderTypes: FieldType[] = ['text', 'textarea', 'number', 'email', 'phone', 'select', 'multi-select', 'conditional-select'];

export const L = (tj: string, ru = tj, en = tj): LocalizedText => ({ tj, ru, en });
export const empty = (): LocalizedText => L('', '', '');

export function options(tj: string[], ru: string[], en: string[]): FieldOption[] {
  return ru.map((label, i) => ({ value: `option-${i + 1}`, label: L(tj[i] ?? label, label, en[i] ?? label) }));
}

const defaultLabels: Record<FieldType, LocalizedText> = {
  'repeat-group': L('Гурӯҳи такроршаванда', 'Повторяемая группа', 'Repeatable group'),
  'input-table': L('Ҷадвали воридкунӣ', 'Таблица ввода', 'Input table'),
  group: L('Гурӯҳ', 'Группа', 'Group'),
  columns: L('Сутунҳо', 'Колонки', 'Columns'),
  tabs: L('Ҷадвалбандҳо', 'Вкладки', 'Tabs'),
  'static-text': L('Маълумот барои аризадиҳанда', 'Информация для заявителя', 'Information for the applicant'),
  divider: L('', '', ''),
  number: L('Адад', 'Число', 'Number'),
  email: L('Почтаи электронӣ', 'Электронная почта', 'Email'),
  phone: L('Телефон', 'Телефон', 'Phone'),
  time: L('Вақт', 'Время', 'Time'),
  'multi-select': L('Интихоби якчанд вариант', 'Множественный выбор', 'Multiple select'),
  checkboxes: L('Гурӯҳи парчамчаҳо', 'Группа флажков', 'Checkbox group'),
  text: L('Матн', 'Текст', 'Text'),
  textarea: L('Матни дароз', 'Длинный текст', 'Long text'),
  select: L('Рӯйхати интихоб', 'Список выбора', 'Select list'),
  'conditional-select': L('Рӯйхат бо майдонҳои шартӣ', 'Список с условными полями', 'Dropdown with conditional fields'),
  segment: L('Интихоби сегментӣ', 'Сегментированный выбор', 'Segmented choice'),
  date: L('Сана ва вақт', 'Дата и время', 'Date and time'),
  file: L('Боргузории файл', 'Загрузка файла', 'File upload'),
  address: L('Суроға', 'Адрес', 'Address'),
  source: L('Маълумоти феҳрист', 'Данные реестра', 'Registry data'),
  consent: L('Тасдиқ / ризоият', 'Подтверждение / согласие', 'Confirmation / consent'),
  fragment: L('Фрагменти омода', 'Готовый фрагмент', 'Reusable fragment'),
};

/** Port of web-dev `createDefaultField`: the field a palette tile adds. */
export function createDefaultField(type: FieldType, existingIds: Iterable<string>): BuilderField {
  const taken = new Set(existingIds);
  let n = 1;
  while (taken.has(`field-${n}`)) n += 1;
  const id = `field-${n}`;
  const base: BuilderField = {
    id, key: id, type, label: defaultLabels[type], placeholder: empty(), help: empty(), required: false, options: [],
  };
  switch (type) {
    case 'text':
      return { ...base, label: L('Номи худро ворид кунед', 'Введите свое имя', 'Enter your name'), placeholder: L('Ҷавоби кӯтоҳ', 'Короткий ответ', 'Short answer') };
    case 'select':
    case 'multi-select':
    case 'checkboxes':
    case 'conditional-select':
      return {
        ...base,
        label: L('Интихоб кунед', 'Выберите', 'Select'),
        placeholder: L('Интихоб кунед', 'Выберите', 'Select'),
        required: true,
        options: options(['Варианти 1', 'Варианти 2', 'Варианти 3'], ['Вариант 1', 'Вариант 2', 'Вариант 3'], ['Option 1', 'Option 2', 'Option 3']),
      };
    case 'segment':
      return { ...base, label: L('Интихоб кунед', 'Выберите', 'Select'), options: options(['Ҳа', 'Не'], ['Да', 'Нет'], ['Yes', 'No']) };
    case 'source':
      return { ...base, label: L('Маълумот аз феҳрист', 'Данные из реестра', 'Registry data'), source: 'аз феҳристи давлатӣ' };
    case 'consent':
      return { ...base, label: L('Тасдиқ мекунам, ки маълумот дуруст аст.', 'Подтверждаю, что данные верны.', 'I confirm that the information is correct.') };
    case 'number':
      return { ...base, placeholder: L('Ададро ворид кунед', 'Введите число', 'Enter a number') };
    case 'email':
      return { ...base, placeholder: L('Масалан, name@example.com', 'Например, name@example.com', 'e.g. name@example.com') };
    case 'phone':
      return { ...base, placeholder: L('Рақами телефонро ворид кунед', 'Введите номер телефона', 'Enter a phone number') };
    case 'date':
      return { ...base, label: L('Санаи интихобшуда', 'Выбранная дата', 'Selected date') };
    case 'file':
      return { ...base, label: L('Ҳуҷҷати замима', 'Приложенный документ', 'Attached document'), required: true, help: L('PDF, JPG, PNG · то 10 МБ', 'PDF, JPG, PNG · до 10 МБ', 'PDF, JPG, PNG · up to 10 MB') };
    case 'address':
      return { ...base, label: L('Суроға', 'Адрес', 'Address') };
    case 'textarea':
      return { ...base, label: L('Эзоҳ', 'Комментарий', 'Comment'), placeholder: L('Ҷавоби муфассал', 'Подробный ответ', 'Detailed answer') };
    default:
      return base;
  }
}
