import type { Lang, StationState } from '../core/types';

export type UpgradeEffect =
  | 'capacity' | 'demand' | 'satisfaction' | 'revenue' | 'expense'
  | 'safety' | 'comfort' | 'commercial' | 'accessibility';

export interface UpgradeDef {
  id: string;
  icon: string;
  name: { ru: string; en: string };
  desc: { ru: string; en: string };
  baseCost: number;
  growth: number;
  maxLevel: number;
  effect: UpgradeEffect;
  perLevel: number;
  gates: { level: number; research: string }[];
}

export const UPGRADE_MAX = 60;

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'capacity', icon: 'users', baseCost: 1400, growth: 1.26, maxLevel: UPGRADE_MAX,
    name: { ru: 'Пропускная способность', en: 'Passenger capacity' },
    desc: { ru: 'Шире вестибюли и переходы. Больше пассажиров проходит станцию без давки.', en: 'Wider concourses and passages. More passengers pass through without crowding.' },
    effect: 'capacity', perLevel: 0.055, gates: [{ level: 20, research: 'infra-3' }, { level: 40, research: 'infra-6' }],
  },
  {
    id: 'escalators', icon: 'stairs', baseCost: 2100, growth: 1.28, maxLevel: UPGRADE_MAX,
    name: { ru: 'Эскалаторы', en: 'Escalators' },
    desc: { ru: 'Дополнительные и более быстрые эскалаторы сокращают время входа и перехода.', en: 'Additional, faster escalators cut entry and transfer times.' },
    effect: 'capacity', perLevel: 0.03, gates: [{ level: 25, research: 'rail-4' }],
  },
  {
    id: 'elevators', icon: 'elevator', baseCost: 1900, growth: 1.27, maxLevel: UPGRADE_MAX,
    name: { ru: 'Лифты', en: 'Elevators' },
    desc: { ru: 'Вертикальный транспорт для маломобильных пассажиров, колясок и багажа.', en: 'Vertical transport for reduced-mobility passengers, strollers and luggage.' },
    effect: 'accessibility', perLevel: 0.9, gates: [{ level: 20, research: 'service-4' }],
  },
  {
    id: 'lighting', icon: 'bulb', baseCost: 700, growth: 1.22, maxLevel: UPGRADE_MAX,
    name: { ru: 'Освещение', en: 'Lighting' },
    desc: { ru: 'Ровный свет на платформах и в переходах повышает ощущение безопасности.', en: 'Even light on platforms and passages improves perceived safety.' },
    effect: 'satisfaction', perLevel: 0.55, gates: [],
  },
  {
    id: 'ventilation', icon: 'wind', baseCost: 1200, growth: 1.24, maxLevel: UPGRADE_MAX,
    name: { ru: 'Вентиляция', en: 'Ventilation' },
    desc: { ru: 'Свежий воздух и нормальная температура в час пик.', en: 'Fresh air and stable temperature at peak hours.' },
    effect: 'comfort', perLevel: 0.65, gates: [{ level: 30, research: 'eco-4' }],
  },
  {
    id: 'cleanliness', icon: 'sparkle', baseCost: 600, growth: 1.21, maxLevel: UPGRADE_MAX,
    name: { ru: 'Чистота', en: 'Cleanliness' },
    desc: { ru: 'Чаще уборка, больше урн и расходных материалов.', en: 'More frequent cleaning, bins and supplies.' },
    effect: 'satisfaction', perLevel: 0.6, gates: [],
  },
  {
    id: 'security', icon: 'shield', baseCost: 1600, growth: 1.25, maxLevel: UPGRADE_MAX,
    name: { ru: 'Охрана', en: 'Security staff' },
    desc: { ru: 'Патрули и посты охраны снижают число инцидентов и краж.', en: 'Patrols and posts reduce incidents and theft.' },
    effect: 'safety', perLevel: 0.8, gates: [{ level: 20, research: 'sec-2' }],
  },
  {
    id: 'cctv', icon: 'camera', baseCost: 1100, growth: 1.23, maxLevel: UPGRADE_MAX,
    name: { ru: 'Видеонаблюдение', en: 'CCTV' },
    desc: { ru: 'Камеры на платформах, в вестибюлях и переходах.', en: 'Cameras on platforms, in concourses and passages.' },
    effect: 'safety', perLevel: 0.6, gates: [{ level: 15, research: 'sec-1' }],
  },
  {
    id: 'gates', icon: 'gate', baseCost: 1300, growth: 1.24, maxLevel: UPGRADE_MAX,
    name: { ru: 'Турникеты', en: 'Ticket gates' },
    desc: { ru: 'Быстрый проход и полный учёт оплаты. Меньше безбилетников.', en: 'Faster entry and complete fare capture. Fewer fare evaders.' },
    effect: 'revenue', perLevel: 0.012, gates: [{ level: 25, research: 'econ-2' }],
  },
  {
    id: 'displays', icon: 'screen', baseCost: 850, growth: 1.22, maxLevel: UPGRADE_MAX,
    name: { ru: 'Информационные экраны', en: 'Information displays' },
    desc: { ru: 'Онлайн-табло с прибытием поездов и пересадками.', en: 'Live arrival boards and transfer guidance.' },
    effect: 'demand', perLevel: 0.008, gates: [{ level: 20, research: 'smart-2' }],
  },
  {
    id: 'accessibility', icon: 'accessible', baseCost: 1500, growth: 1.25, maxLevel: UPGRADE_MAX,
    name: { ru: 'Доступная среда', en: 'Step-free access' },
    desc: { ru: 'Пандусы, тактильная плитка, широкие двери и понятная навигация.', en: 'Ramps, tactile paving, wide doors and clear wayfinding.' },
    effect: 'accessibility', perLevel: 1.1, gates: [{ level: 20, research: 'service-3' }],
  },
  {
    id: 'platforms', icon: 'platform', baseCost: 2400, growth: 1.28, maxLevel: UPGRADE_MAX,
    name: { ru: 'Платформы', en: 'Platforms' },
    desc: { ru: 'Уширение платформ, новые края и безопасные зоны ожидания.', en: 'Wider platforms, new edges and safe waiting zones.' },
    effect: 'capacity', perLevel: 0.04, gates: [{ level: 30, research: 'rail-5' }],
  },
  {
    id: 'commercial', icon: 'shop', baseCost: 2200, growth: 1.29, maxLevel: UPGRADE_MAX,
    name: { ru: 'Коммерческие площади', en: 'Retail space' },
    desc: { ru: 'Магазины, кофейни и аренда площадей в переходах.', en: 'Shops, cafés and rented space in passages.' },
    effect: 'commercial', perLevel: 0.05, gates: [{ level: 20, research: 'econ-3' }],
  },
  {
    id: 'comfort', icon: 'seat', baseCost: 1000, growth: 1.23, maxLevel: UPGRADE_MAX,
    name: { ru: 'Комфорт', en: 'Passenger comfort' },
    desc: { ru: 'Скамьи, климат, тишина и нормальные зоны ожидания.', en: 'Benches, climate, quiet and proper waiting areas.' },
    effect: 'comfort', perLevel: 0.75, gates: [{ level: 25, research: 'service-2' }],
  },
  {
    id: 'emergency', icon: 'alert', baseCost: 1700, growth: 1.25, maxLevel: UPGRADE_MAX,
    name: { ru: 'Аварийные системы', en: 'Emergency systems' },
    desc: { ru: 'Пожарная сигнализация, эвакуационные выходы, связь.', en: 'Fire alarms, evacuation exits and communications.' },
    effect: 'safety', perLevel: 1.0, gates: [{ level: 20, research: 'sec-4' }],
  },
  {
    id: 'energy', icon: 'bolt', baseCost: 2000, growth: 1.27, maxLevel: UPGRADE_MAX,
    name: { ru: 'Энергоэффективность', en: 'Energy efficiency' },
    desc: { ru: 'Рекуперация, LED-освещение и умные системы управления.', en: 'Regenerative braking, LED lighting and smart controls.' },
    effect: 'expense', perLevel: 0.009, gates: [{ level: 20, research: 'eco-2' }, { level: 45, research: 'eco-6' }],
  },
];

export const UPGRADE_MAP = new Map(UPGRADES.map(u => [u.id, u]));

export interface StationBonuses {
  capacity: number;
  demand: number;
  satisfaction: number;
  revenue: number;
  expense: number;
  safety: number;
}

export function stationBonuses(upgrades: Record<string, number> | undefined): StationBonuses {
  const b: StationBonuses = { capacity: 1, demand: 1, satisfaction: 0, revenue: 1, expense: 1, safety: 0 };
  if (!upgrades) return b;
  for (const def of UPGRADES) {
    const lvl = upgrades[def.id] || 0;
    if (!lvl) continue;
    switch (def.effect) {
      case 'capacity': b.capacity += def.perLevel * lvl; break;
      case 'demand': b.demand += def.perLevel * lvl; break;
      case 'satisfaction': b.satisfaction += def.perLevel * lvl; break;
      case 'comfort': b.satisfaction += def.perLevel * lvl * 0.8; b.demand += def.perLevel * lvl * 0.15; break;
      case 'accessibility': b.satisfaction += def.perLevel * lvl * 0.7; b.demand += def.perLevel * lvl * 0.004; break;
      case 'revenue': b.revenue += def.perLevel * lvl; break;
      case 'commercial': b.revenue += def.perLevel * lvl; break;
      case 'expense': b.expense -= def.perLevel * lvl; break;
      case 'safety': b.safety += def.perLevel * lvl; break;
    }
  }
  b.capacity = Math.min(b.capacity, 5.2);
  b.expense = Math.max(b.expense, 0.5);
  return b;
}

export function upgradeCost(def: UpgradeDef, level: number, costIndex: number): number {
  return Math.round(def.baseCost * Math.pow(def.growth, level) * (0.7 + costIndex * 0.3));
}

export function upgradeGate(def: UpgradeDef, level: number, research: Record<string, number>): { level: number; research: string } | null {
  for (const g of def.gates) {
    if (level >= g.level && !(research[g.research] > 0)) return g;
  }
  return null;
}

export function hasAffordableUpgrade(
  upgrades: Record<string, number> | undefined,
  research: Record<string, number>,
  costIndex: number,
  money: number,
  defs: UpgradeDef[] = UPGRADES,
): boolean {
  return defs.some(def => {
    const lvl = upgrades?.[def.id] || 0;
    if (lvl >= def.maxLevel || upgradeGate(def, lvl, research)) return false;
    return money >= upgradeCost(def, lvl, costIndex);
  });
}

export function totalUpgradeLevels(owned: Record<string, StationState>): number {
  let n = 0;
  for (const s of Object.values(owned)) for (const l of Object.values(s.upgrades)) n += l;
  return n;
}

export function upgradeName(def: UpgradeDef, lang: Lang): string {
  return def.name[lang];
}
