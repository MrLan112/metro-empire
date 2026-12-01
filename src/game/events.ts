import type { CityData, CityState, GameState } from '../core/types';

export interface EventChoice {
  id: string;
  label: { ru: string; en: string };
  money?: number;
  rp?: number;
  demand?: number;
  cost?: number;
  revenue?: number;
  satisfaction?: number;
  durationHours?: number;
}

export interface EventDef {
  id: string;
  icon: string;
  title: { ru: string; en: string };
  desc: { ru: string; en: string };
  durationHours: number;
  choices: EventChoice[];
}

export const EVENTS: EventDef[] = [
  {
    id: 'breakdown', icon: 'wrench', durationHours: 8,
    title: { ru: 'Сбой в тоннеле', en: 'Tunnel failure' },
    desc: { ru: 'На перегоне обнаружен дефект пути. Движение замедлено.', en: 'A track defect was found between stations. Service is slowed.' },
    choices: [
      { id: 'repair', label: { ru: 'Срочный ремонт', en: 'Emergency repair' }, money: -18000, demand: 1.02, durationHours: 4 },
      { id: 'delay', label: { ru: 'Отложить до ночи', en: 'Defer to night' }, money: -2000, demand: 0.86, satisfaction: -5, durationHours: 8 },
    ],
  },
  {
    id: 'inspection', icon: 'clipboard', durationHours: 10,
    title: { ru: 'Проверка инспекции', en: 'Regulatory inspection' },
    desc: { ru: 'Городская инспекция проверяет безопасность и доступность станций.', en: 'The city inspector is checking station safety and accessibility.' },
    choices: [
      { id: 'invest', label: { ru: 'Провести работы', en: 'Fund upgrades' }, money: -26000, satisfaction: 3, durationHours: 12 },
      { id: 'risk', label: { ru: 'Принять риск', en: 'Accept the risk' }, money: -42000, demand: 0.96, durationHours: 8 },
    ],
  },
  {
    id: 'tourist', icon: 'landmark', durationHours: 12,
    title: { ru: 'Туристический сезон', en: 'Tourist season' },
    desc: { ru: 'В город приехали туристы. Можно усилить продвижение сети.', en: 'Tourists are arriving. You can promote the network.' },
    choices: [
      { id: 'campaign', label: { ru: 'Кампания за 20 000 ₡', en: 'Campaign for 20,000' }, money: -20000, demand: 1.22, revenue: 1.1, durationHours: 48 },
      { id: 'normal', label: { ru: 'Работать как обычно', en: 'Operate as usual' }, demand: 1.08, durationHours: 24 },
    ],
  },
  {
    id: 'holiday', icon: 'calendar', durationHours: 10,
    title: { ru: 'Городской праздник', en: 'City holiday' },
    desc: { ru: 'Массовые гуляния в центре. Пассажиропоток растёт вечером.', en: 'Central celebrations. Evening passenger traffic is rising.' },
    choices: [
      { id: 'extra', label: { ru: 'Усилить график', en: 'Add extra service' }, money: -14000, demand: 1.16, satisfaction: 4, durationHours: 24 },
      { id: 'normal', label: { ru: 'Обычный график', en: 'Keep normal service' }, demand: 1.1, satisfaction: -6, durationHours: 24 },
    ],
  },
  {
    id: 'sports', icon: 'stadium', durationHours: 6,
    title: { ru: 'Матч на стадионе', en: 'Stadium match' },
    desc: { ru: 'Большой матч соберёт десятки тысяч болельщиков.', en: 'A major match will draw tens of thousands of fans.' },
    choices: [
      { id: 'special', label: { ru: 'Специальные рейсы', en: 'Special services' }, money: -16000, demand: 1.3, revenue: 1.15, durationHours: 12 },
      { id: 'normal', label: { ru: 'Штатный режим', en: 'Standard operations' }, demand: 1.12, satisfaction: -4, durationHours: 12 },
    ],
  },
  {
    id: 'storm', icon: 'cloud', durationHours: 8,
    title: { ru: 'Ливень и подтопление', en: 'Storm flooding' },
    desc: { ru: 'Вода попала в вестибюли нескольких станций.', en: 'Water has entered several station concourses.' },
    choices: [
      { id: 'pump', label: { ru: 'Откачать воду', en: 'Pump out water' }, money: -22000, demand: 0.98, durationHours: 6 },
      { id: 'close', label: { ru: 'Закрыть часть станций', en: 'Close affected stations' }, demand: 0.72, satisfaction: -8, durationHours: 18 },
    ],
  },
  {
    id: 'strike', icon: 'users', durationHours: 8,
    title: { ru: 'Требования профсоюза', en: 'Union demands' },
    desc: { ru: 'Сотрудники требуют повышения зарплаты и улучшения условий.', en: 'Staff demand higher pay and better conditions.' },
    choices: [
      { id: 'deal', label: { ru: 'Подписать соглашение', en: 'Sign an agreement' }, money: -30000, satisfaction: 2, durationHours: 12 },
      { id: 'replace', label: { ru: 'Отказать', en: 'Refuse' }, demand: 0.88, satisfaction: -9, durationHours: 24 },
    ],
  },
  {
    id: 'vandalism', icon: 'shield', durationHours: 6,
    title: { ru: 'Вандализм', en: 'Vandalism' },
    desc: { ru: 'Разбиты стёкла и повреждены информационные экраны.', en: 'Windows and information screens have been damaged.' },
    choices: [
      { id: 'repair', label: { ru: 'Восстановить сразу', en: 'Repair immediately' }, money: -9000, satisfaction: 1, durationHours: 4 },
      { id: 'later', label: { ru: 'Позже', en: 'Later' }, satisfaction: -4, revenue: 0.94, durationHours: 24 },
    ],
  },
  {
    id: 'energy', icon: 'bolt', durationHours: 12,
    title: { ru: 'Скачок цен на энергию', en: 'Energy price spike' },
    desc: { ru: 'Поставщик предлагает зафиксировать тариф или работать по рынку.', en: 'The supplier offers a fixed tariff or spot pricing.' },
    choices: [
      { id: 'fixed', label: { ru: 'Фиксированный тариф', en: 'Fix the tariff' }, money: -24000, cost: 0.97, durationHours: 72 },
      { id: 'spot', label: { ru: 'Рыночная цена', en: 'Spot price' }, cost: 1.16, durationHours: 48 },
    ],
  },
  {
    id: 'cyber', icon: 'cpu', durationHours: 8,
    title: { ru: 'Кибератака на диспетчерскую', en: 'Cyberattack on dispatch' },
    desc: { ru: 'Зафиксирована попытка взлома систем управления.', en: 'An intrusion attempt hit the control systems.' },
    choices: [
      { id: 'defend', label: { ru: 'Усилить защиту', en: 'Harden systems' }, money: -35000, satisfaction: 1, durationHours: 12 },
      { id: 'restore', label: { ru: 'Восстанавливать вручную', en: 'Restore manually' }, revenue: 0.85, satisfaction: -5, durationHours: 24 },
    ],
  },
  {
    id: 'grant', icon: 'coins', durationHours: 14,
    title: { ru: 'Городской грант', en: 'City grant' },
    desc: { ru: 'Город предлагает субсидию на развитие сети.', en: 'The city offers a subsidy for network development.' },
    choices: [
      { id: 'accept', label: { ru: 'Принять 60 000 ₡', en: 'Accept 60,000' }, money: 60000, demand: 1.05, durationHours: 24 },
      { id: 'decline', label: { ru: 'Отказаться', en: 'Decline' }, rp: 120, durationHours: 1 },
    ],
  },
  {
    id: 'attraction-open', icon: 'landmark', durationHours: 12,
    title: { ru: 'Открытие новой достопримечательности', en: 'New attraction opening' },
    desc: { ru: 'Рядом со станцией открывается крупный культурный объект.', en: 'A major cultural venue opens near a station.' },
    choices: [
      { id: 'partner', label: { ru: 'Стать партнёром', en: 'Become a partner' }, money: -18000, demand: 1.14, revenue: 1.08, durationHours: 48 },
      { id: 'ignore', label: { ru: 'Не участвовать', en: 'Stay out' }, demand: 1.03, durationHours: 24 },
    ],
  },
];

export const EVENT_MAP = new Map(EVENTS.map(e => [e.id, e]));

export function applyEventChoice(
  state: GameState, cs: CityState, def: EventDef, choice: EventChoice, now = Date.now(),
): void {
  if (choice.money) state.money += choice.money;
  if (choice.rp) state.researchPoints += choice.rp;
  const hours = choice.durationHours || def.durationHours;
  const until = Math.max(cs.modifiers.until, now + hours * 3600 * 1000);
  cs.modifiers.until = until;
  if (choice.demand) cs.modifiers.demand *= choice.demand;
  if (choice.cost) cs.modifiers.cost *= choice.cost;
  if (choice.revenue) cs.modifiers.revenue *= choice.revenue;
  if (choice.satisfaction) cs.modifiers.satisfaction += choice.satisfaction;
}

export function pickEvent(seed = Math.random()): EventDef {
  return EVENTS[Math.floor(seed * EVENTS.length) % EVENTS.length];
}
