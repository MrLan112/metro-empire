import type { Lang } from '../core/types';

export type ResearchEffect =
  | 'ticket' | 'demand' | 'capacity' | 'satisfaction' | 'expense' | 'trainSpeed'
  | 'reliability' | 'buildCost' | 'researchGain' | 'attractionRevenue' | 'energy'
  | 'frequency' | 'safety' | 'offline' | 'commercial' | 'reputation';

export interface ResearchCategory {
  id: string;
  icon: string;
  name: { ru: string; en: string };
}

export interface ResearchDef {
  id: string;
  category: string;
  tier: number;
  icon: string;
  name: { ru: string; en: string };
  effect: ResearchEffect;
  perLevel: number;
  maxLevel: number;
  cost: number;
  unlocks?: string[];
}

export const RESEARCH_CATEGORIES: ResearchCategory[] = [
  { id: 'rail', icon: 'track', name: { ru: 'Путевое хозяйство', en: 'Railway engineering' } },
  { id: 'automation', icon: 'cpu', name: { ru: 'Автоматизация', en: 'Automation' } },
  { id: 'ai', icon: 'brain', name: { ru: 'Искусственный интеллект', en: 'Artificial intelligence' } },
  { id: 'energy', icon: 'bolt', name: { ru: 'Энергетика', en: 'Energy' } },
  { id: 'service', icon: 'users', name: { ru: 'Пассажирский сервис', en: 'Passenger services' } },
  { id: 'infra', icon: 'building', name: { ru: 'Инфраструктура', en: 'Infrastructure' } },
  { id: 'security', icon: 'shield', name: { ru: 'Безопасность', en: 'Security' } },
  { id: 'construction', icon: 'crane', name: { ru: 'Строительство', en: 'Construction' } },
  { id: 'econ', icon: 'coins', name: { ru: 'Экономика', en: 'Economics' } },
  { id: 'logistics', icon: 'route', name: { ru: 'Логистика', en: 'Logistics' } },
  { id: 'trains', icon: 'train', name: { ru: 'Подвижной состав', en: 'Rolling stock' } },
  { id: 'smart', icon: 'screen', name: { ru: 'Умные станции', en: 'Smart stations' } },
  { id: 'eco', icon: 'leaf', name: { ru: 'Экология', en: 'Environment' } },
];

type Row = [string, string, ResearchEffect, number];

const ROWS: Record<string, Row[]> = {
  rail: [
    ['Обследование пути', 'Track inspection', 'reliability', 0.012],
    ['Рельсосмазывание', 'Rail lubrication', 'trainSpeed', 0.012],
    ['Бесстыковой путь', 'Continuous welded rail', 'trainSpeed', 0.014],
    ['Усиление тоннелей', 'Tunnel reinforcement', 'capacity', 0.012],
    ['Виброгашение', 'Vibration damping', 'satisfaction', 0.35],
    ['Скоростные стрелки', 'High-speed switches', 'frequency', 0.009],
    ['Термостабилизация грунта', 'Ground thermal stabilization', 'capacity', 0.016],
    ['Автоматический обход пути', 'Automated track inspection', 'reliability', 0.02],
  ],
  automation: [
    ['Автоведение поездов', 'Automatic train operation', 'frequency', 0.01],
    ['Интервальное регулирование', 'Headway control', 'frequency', 0.011],
    ['Диспетчерская централизация', 'Centralized dispatch', 'reliability', 0.014],
    ['Системы GoA2', 'GoA2 signalling', 'frequency', 0.013],
    ['GoA3 без машиниста', 'GoA3 automation', 'frequency', 0.015],
    ['GoA4 полностью автономный', 'GoA4 driverless', 'frequency', 0.02],
    ['Цифровые двойники', 'Digital twins', 'satisfaction', 0.45],
    ['Предиктивное управление', 'Predictive operations', 'reliability', 0.022],
  ],
  ai: [
    ['Прогноз пассажиропотока', 'Demand forecasting', 'demand', 0.012],
    ['Оптимизация расписания', 'Timetable optimization', 'frequency', 0.009],
    ['Компьютерное зрение', 'Computer vision', 'safety', 0.35],
    ['Динамические цены', 'Dynamic pricing', 'ticket', 0.014],
    ['Управление толпой', 'Crowd management', 'satisfaction', 0.4],
    ['ИИ-диспетчер', 'AI dispatcher', 'frequency', 0.014],
    ['Автономное обслуживание', 'Autonomous maintenance', 'expense', 0.012],
    ['Нейросетевая безопасность', 'Neural security', 'safety', 0.6],
  ],
  energy: [
    ['Рекуперация энергии', 'Regenerative braking', 'expense', 0.012],
    ['LED-освещение', 'LED lighting', 'energy', 0.018],
    ['Тяговые подстанции', 'Traction substations', 'energy', 0.014],
    ['Солнечные панели депо', 'Depot solar panels', 'expense', 0.01],
    ['Накопители энергии', 'Energy storage', 'expense', 0.014],
    ['Умные сети', 'Smart grid', 'energy', 0.02],
    ['Геотермальные системы', 'Geothermal systems', 'expense', 0.016],
    ['Углеродно-нейтральное депо', 'Carbon-neutral depot', 'expense', 0.02],
  ],
  service: [
    ['Информационные табло', 'Passenger information', 'satisfaction', 0.4],
    ['Комфортные зоны', 'Comfort zones', 'satisfaction', 0.45],
    ['Безбарьерная среда', 'Step-free access', 'demand', 0.009],
    ['Сервис для туристов', 'Tourist services', 'attractionRevenue', 0.02],
    ['Единый билет', 'Integrated ticketing', 'ticket', 0.012],
    ['Программы лояльности', 'Loyalty programs', 'commercial', 0.016],
    ['Персональные маршруты', 'Personalized routing', 'demand', 0.014],
    ['Сервис предсказания', 'Predictive service', 'satisfaction', 0.55],
  ],
  infra: [
    ['Обследование сооружений', 'Structure inspection', 'capacity', 0.01],
    ['Водоотведение', 'Drainage', 'expense', 0.008],
    ['Вентиляция тоннелей', 'Tunnel ventilation', 'satisfaction', 0.35],
    ['Усиление платформ', 'Platform strengthening', 'capacity', 0.014],
    ['Ремонтные депо', 'Maintenance depots', 'reliability', 0.014],
    ['Модульные станции', 'Modular stations', 'buildCost', 0.015],
    ['Подземные хабы', 'Underground hubs', 'capacity', 0.018],
    ['Адаптивная инфраструктура', 'Adaptive infrastructure', 'capacity', 0.022],
  ],
  security: [
    ['Видеоаналитика', 'Video analytics', 'safety', 0.4],
    ['Профилирование рисков', 'Risk profiling', 'safety', 0.45],
    ['Датчики на платформах', 'Platform sensors', 'safety', 0.5],
    ['Системы эвакуации', 'Evacuation systems', 'safety', 0.55],
    ['Киберзащита', 'Cybersecurity', 'reliability', 0.014],
    ['Биометрический проход', 'Biometric access', 'satisfaction', 0.3],
    ['Антитеррор-системы', 'Counter-terror systems', 'safety', 0.7],
    ['Центр безопасности', 'Security operations center', 'safety', 0.8],
  ],
  construction: [
    ['Геодезия и BIM', 'Surveying and BIM', 'buildCost', 0.012],
    ['Щитовая проходка', 'TBM tunneling', 'buildCost', 0.016],
    ['Заморозка грунта', 'Ground freezing', 'buildCost', 0.018],
    ['Топ-даун строительство', 'Top-down construction', 'buildCost', 0.02],
    ['Модульные платформы', 'Prefab platforms', 'buildCost', 0.022],
    ['Бестраншейные методы', 'Trenchless methods', 'buildCost', 0.024],
    ['Роботизированная сборка', 'Robotic assembly', 'buildCost', 0.026],
    ['Скоростное строительство', 'Rapid construction', 'buildCost', 0.03],
  ],
  econ: [
    ['Анализ стоимости', 'Cost analysis', 'ticket', 0.01],
    ['Учёт оплаты', 'Fare capture', 'ticket', 0.012],
    ['Коммерческая аренда', 'Commercial leasing', 'commercial', 0.018],
    ['Динамическое ценообразование', 'Dynamic pricing', 'ticket', 0.016],
    ['ГЧП-модели', 'PPP models', 'researchGain', 0.02],
    ['Туристические пакеты', 'Tourist packages', 'attractionRevenue', 0.024],
    ['Облигации развития', 'Development bonds', 'researchGain', 0.03],
    ['Глобальный холдинг', 'Global holding', 'ticket', 0.024],
  ],
  logistics: [
    ['Логистика депо', 'Depot logistics', 'reliability', 0.012],
    ['Оборот поездов', 'Train turnaround', 'frequency', 0.01],
    ['Управление парком', 'Fleet management', 'reliability', 0.014],
    ['Складские хабы', 'Parts hubs', 'expense', 0.01],
    ['Ремонт по состоянию', 'Condition-based maintenance', 'reliability', 0.018],
    ['Синхромодальные пересадки', 'Timed transfers', 'frequency', 0.012],
    ['Автоматические склады', 'Automated warehouses', 'expense', 0.016],
    ['Глобальная логистика', 'Global logistics', 'frequency', 0.018],
  ],
  trains: [
    ['Асинхронные двигатели', 'AC traction motors', 'trainSpeed', 0.014],
    ['Лёгкие кузова', 'Lightweight bodies', 'trainSpeed', 0.016],
    ['Рекуперативное торможение', 'Regenerative braking', 'expense', 0.012],
    ['Широкие двери', 'Wide doors', 'capacity', 0.014],
    ['Климат-контроль', 'Climate control', 'satisfaction', 0.4],
    ['Двери на платформах', 'Platform screen doors', 'safety', 0.5],
    ['Поезда нового поколения', 'Next-gen rolling stock', 'trainSpeed', 0.022],
    ['Беспилотный состав', 'Driverless rolling stock', 'capacity', 0.024],
  ],
  smart: [
    ['Датчики пассажиропотока', 'Passenger sensors', 'demand', 0.01],
    ['Цифровые указатели', 'Digital wayfinding', 'satisfaction', 0.35],
    ['Умное освещение', 'Smart lighting', 'satisfaction', 0.4],
    ['Бесконтактная оплата', 'Contactless payment', 'ticket', 0.012],
    ['Умные турникеты', 'Smart gates', 'capacity', 0.012],
    ['Аналитика станции', 'Station analytics', 'commercial', 0.016],
    ['Роботы-помощники', 'Service robots', 'satisfaction', 0.5],
    ['Полностью умная станция', 'Fully smart station', 'demand', 0.02],
  ],
  eco: [
    ['Сортировка отходов', 'Waste sorting', 'expense', 0.008],
    ['Энергосбережение', 'Energy saving', 'energy', 0.016],
    ['Шумозащита', 'Noise reduction', 'satisfaction', 0.4],
    ['Качество воздуха', 'Air quality', 'satisfaction', 0.45],
    ['Зелёные крыши', 'Green roofs', 'expense', 0.012],
    ['Восстановление тепла', 'Heat recovery', 'expense', 0.016],
    ['Экологичные материалы', 'Sustainable materials', 'reputation', 0.5],
    ['Климатическая нейтральность', 'Climate neutrality', 'reputation', 0.8],
  ],
};

const UNLOCKS: Record<string, string[]> = {
  'trains-2': ['classic'],
  'trains-3': ['metro-2010'],
  'trains-4': ['inspiro'],
  'trains-5': ['metropolis'],
  'trains-6': ['atrain'],
  'trains-7': ['movia'],
  'trains-8': ['nextgen'],
  'automation-2': ['rotem'],
  'automation-4': ['goa2'],
  'automation-6': ['goa4'],
  'energy-5': ['eco'],
  'service-5': ['lux'],
  'ai-6': ['ai-train'],
  'rail-7': ['crrc'],
};

const CAT_FACTOR: Record<string, number> = {
  rail: 1.0, automation: 1.25, ai: 1.4, energy: 1.0, service: 1.05, infra: 1.1,
  security: 1.05, construction: 1.15, econ: 1.2, logistics: 1.05, trains: 1.3, smart: 1.2, eco: 1.1,
};

export const RESEARCH: ResearchDef[] = [];
for (const cat of RESEARCH_CATEGORIES) {
  ROWS[cat.id].forEach((row, i) => {
    const tier = i + 1;
    const id = `${cat.id}-${tier}`;
    RESEARCH.push({
      id, category: cat.id, tier, icon: cat.icon,
      name: { ru: row[0], en: row[1] },
      effect: row[2], perLevel: row[3],
      maxLevel: 5 + tier,
      cost: Math.round(35 * Math.pow(1.52, tier - 1) * (CAT_FACTOR[cat.id] || 1)),
      unlocks: UNLOCKS[id],
    });
  });
}

export const RESEARCH_MAP = new Map(RESEARCH.map(r => [r.id, r]));

export function researchCost(def: ResearchDef, level: number): number {
  return Math.round(def.cost * Math.pow(1.45, level));
}

export function hasAffordableResearch(
  levels: Record<string, number>,
  points: number,
  defs: ResearchDef[] = RESEARCH,
): boolean {
  return defs.some(def => {
    const lvl = levels[def.id] || 0;
    return lvl < def.maxLevel && points >= researchCost(def, lvl);
  });
}

export function researchName(id: string, lang: Lang): string {
  const d = RESEARCH_MAP.get(id);
  return d ? d.name[lang] : id;
}

const EFFECT_TEXT: Record<ResearchEffect, { ru: string; en: string }> = {
  ticket: { ru: 'доходу от билетов', en: 'ticket revenue' },
  demand: { ru: 'пассажиропотоку', en: 'passenger demand' },
  capacity: { ru: 'пропускной способности', en: 'network capacity' },
  satisfaction: { ru: 'удовлетворённости', en: 'satisfaction' },
  expense: { ru: 'снижению расходов', en: 'cost reduction' },
  trainSpeed: { ru: 'скорости поездов', en: 'train speed' },
  reliability: { ru: 'надёжности', en: 'reliability' },
  buildCost: { ru: 'снижению стоимости строительства', en: 'build cost reduction' },
  researchGain: { ru: 'получению исследований', en: 'research gain' },
  attractionRevenue: { ru: 'доходу достопримечательностей', en: 'attraction revenue' },
  energy: { ru: 'энергоэффективности', en: 'energy efficiency' },
  frequency: { ru: 'частоте движения', en: 'service frequency' },
  safety: { ru: 'безопасности', en: 'safety' },
  offline: { ru: 'доходу в офлайне', en: 'offline income' },
  commercial: { ru: 'коммерческому доходу', en: 'commercial revenue' },
  reputation: { ru: 'репутации', en: 'reputation' },
};

export function effectText(def: ResearchDef, lang: Lang): string {
  const pct = ['satisfaction', 'safety', 'reputation'].includes(def.effect);
  const value = pct ? def.perLevel.toFixed(2).replace(/\.?0+$/, '') : (def.perLevel * 100).toFixed(1).replace(/\.0$/, '');
  const sign = '+';
  return lang === 'ru'
    ? `${sign}${value}${pct ? '' : '%'} к ${EFFECT_TEXT[def.effect].ru} за уровень`
    : `${sign}${value}${pct ? '' : '%'} ${EFFECT_TEXT[def.effect].en} per level`;
}

export interface ResearchBonuses {
  ticket: number; demand: number; capacity: number; satisfaction: number; expense: number;
  trainSpeed: number; reliability: number; buildCost: number; researchGain: number;
  attractionRevenue: number; energy: number; frequency: number; safety: number;
  offline: number; commercial: number; reputation: number;
}

export function researchBonuses(levels: Record<string, number>): ResearchBonuses {
  const b: ResearchBonuses = {
    ticket: 0, demand: 0, capacity: 0, satisfaction: 0, expense: 0, trainSpeed: 0,
    reliability: 0, buildCost: 0, researchGain: 0, attractionRevenue: 0, energy: 0,
    frequency: 0, safety: 0, offline: 0, commercial: 0, reputation: 0,
  };
  for (const [id, lvl] of Object.entries(levels)) {
    const d = RESEARCH_MAP.get(id);
    if (!d || !lvl) continue;
    b[d.effect] += d.perLevel * lvl;
  }
  return b;
}
