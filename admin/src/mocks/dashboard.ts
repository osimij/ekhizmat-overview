import type { IconName, TileShape, TileTone } from '@/components';

export const dashboardHero = {
  title: ['Администратор создаёт новую услугу сам', '— без разработчика'],
  lead:
    'Управляйте реестром услуг и форм в одном месте, создавайте услугу как черновик и независимо подготавливайте форму заявления с живым предпросмотром. Опубликованную форму затем привяжите к услуге, а саму услугу публикуйте только после проверки.',
};

export type QuickLink = { key: string; title: string; text: string; href: string; icon: IconName; tone: TileTone; shape: TileShape };

export const quickLinks: QuickLink[] = [
  { key: 'K1', title: 'Реестр услуг', href: '/services', icon: 'cat-cert', tone: 'blue', shape: 'squircle',
    text: 'Все услуги — опубликованные и черновики. Ищите, фильтруйте и открывайте любую услугу для редактирования.' },
  { key: 'K2', title: 'Новая услуга', href: '/services/new', icon: 'plus', tone: 'teal', shape: 'soft',
    text: 'Создайте запись услуги с выбранным процессом и основными данными. Форма заявления создаётся отдельно и привязывается позднее.' },
  { key: 'K3', title: 'Редактор форм', href: '/forms', icon: 'edit', tone: 'violet', shape: 'leaf',
    text: 'Создавайте форму заявления независимо, настраивайте поля и предпросмотр. Опубликованную версию позднее можно привязать к услуге.' },
];

export type Step = { n: string; title: string; text: string; icon: IconName; tone: TileTone; shape: TileShape };

export const howItWorks: Step[] = [
  { n: '01', title: 'Начало', icon: 'plus', tone: 'teal', shape: 'soft', text: 'Создайте запись услуги или независимую форму как черновик.' },
  { n: '02', title: 'Процесс', icon: 'edit', tone: 'blue', shape: 'squircle', text: 'Выберите серверный процесс и настройте этапы услуги.' },
  { n: '03', title: 'Поля', icon: 'dots', tone: 'violet', shape: 'leaf', text: 'Добавьте в форму текст, список, дату, файл и данные реестра.' },
  { n: '04', title: 'Предпросмотр', icon: 'eye', tone: 'amber', shape: 'soft', text: 'Проверьте форму глазами гражданина до сохранения и публикации.' },
  { n: '05', title: 'Публикация', icon: 'check', tone: 'green', shape: 'circle', text: 'Опубликуйте форму, привяжите её к услуге, затем проверьте и опубликуйте услугу.' },
];
