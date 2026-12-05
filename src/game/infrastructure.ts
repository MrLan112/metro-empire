export type InfraEffect = 'capacity' | 'speed' | 'frequency' | 'reliability' | 'safety' | 'satisfaction' | 'expense';

export interface InfraDef {
  id: string;
  icon: string;
  name: { ru: string; en: string };
  desc: { ru: string; en: string };
  effect: InfraEffect;
  perLevel: number;
  baseCost: number;
  maxLevel: number;
}

export const INFRASTRUCTURE: InfraDef[] = [
  {
    id: 'tunnels', icon: 'tunnel', baseCost: 16000, maxLevel: 30, effect: 'capacity', perLevel: 0.025,
    name: { ru: 'Тоннели', en: 'Tunnels' },
    desc: { ru: 'Усиление обделки и увеличение габарита для более плотного движения.', en: 'Lining reinforcement and larger clearance for denser service.' },
  },
  {
    id: 'tracks', icon: 'track', baseCost: 14000, maxLevel: 30, effect: 'speed', perLevel: 0.018,
    name: { ru: 'Путь и стрелки', en: 'Tracks and switches' },
    desc: { ru: 'Бесстыковой путь и скоростные стрелочные переводы.', en: 'Welded rail and high-speed switches.' },
  },
  {
    id: 'depots', icon: 'depot', baseCost: 18000, maxLevel: 30, effect: 'reliability', perLevel: 0.02,
    name: { ru: 'Депо', en: 'Depots' },
    desc: { ru: 'Стоянка, мойка и плановый ремонт подвижного состава.', en: 'Stabling, washing and scheduled rolling-stock repair.' },
  },
  {
    id: 'substations', icon: 'bolt', baseCost: 15000, maxLevel: 30, effect: 'expense', perLevel: 0.014,
    name: { ru: 'Тяговые подстанции', en: 'Traction substations' },
    desc: { ru: 'Надёжное питание и снижение потерь в сети.', en: 'Reliable power supply and lower network losses.' },
  },
  {
    id: 'signaling', icon: 'signal', baseCost: 17000, maxLevel: 30, effect: 'frequency', perLevel: 0.014,
    name: { ru: 'Светофоры и СЦБ', en: 'Signalling' },
    desc: { ru: 'Автоблокировка и безопасные интервалы между поездами.', en: 'Automatic block signalling and safe headways.' },
  },
  {
    id: 'atc', icon: 'cpu', baseCost: 22000, maxLevel: 30, effect: 'frequency', perLevel: 0.019,
    name: { ru: 'Автоведение', en: 'Automatic train control' },
    desc: { ru: 'Централизованное управление движением и точные остановки.', en: 'Centralized movement control and precise stops.' },
  },
  {
    id: 'dispatch', icon: 'headset', baseCost: 12000, maxLevel: 30, effect: 'satisfaction', perLevel: 0.45,
    name: { ru: 'Диспетчерская', en: 'Dispatch center' },
    desc: { ru: 'Единый центр управления, оповещения и помощи пассажирам.', en: 'Unified control, announcements and passenger assistance.' },
  },
  {
    id: 'maintenance', icon: 'wrench', baseCost: 13000, maxLevel: 30, effect: 'reliability', perLevel: 0.022,
    name: { ru: 'Ремонтные центры', en: 'Maintenance centers' },
    desc: { ru: 'Диагностика, ремонт и замена оборудования по состоянию.', en: 'Diagnostics, repair and condition-based replacement.' },
  },
  {
    id: 'ventilation', icon: 'wind', baseCost: 11000, maxLevel: 30, effect: 'satisfaction', perLevel: 0.38,
    name: { ru: 'Вентиляция тоннелей', en: 'Tunnel ventilation' },
    desc: { ru: 'Воздухообмен, дымоудаление и температурный режим.', en: 'Air exchange, smoke extraction and temperature control.' },
  },
  {
    id: 'emergency', icon: 'alert', baseCost: 12500, maxLevel: 30, effect: 'safety', perLevel: 0.5,
    name: { ru: 'Аварийная инфраструктура', en: 'Emergency infrastructure' },
    desc: { ru: 'Эвакуационные выходы, связь и резервное питание.', en: 'Evacuation exits, communications and backup power.' },
  },
  {
    id: 'control', icon: 'screen', baseCost: 20000, maxLevel: 30, effect: 'expense', perLevel: 0.018,
    name: { ru: 'Центр управления', en: 'Operations control' },
    desc: { ru: 'Мониторинг сети в реальном времени и оптимизация ресурсов.', en: 'Real-time network monitoring and resource optimization.' },
  },
];

export const INFRA_MAP = new Map(INFRASTRUCTURE.map(i => [i.id, i]));

export function infraCost(def: InfraDef, level: number, costIndex: number): number {
  return Math.round(def.baseCost * Math.pow(1.2, level) * (0.7 + costIndex * 0.3));
}

export function hasAffordableInfrastructure(
  levels: Record<string, number>,
  costIndex: number,
  money: number,
  defs: InfraDef[] = INFRASTRUCTURE,
): boolean {
  return defs.some(def => {
    const lvl = levels[def.id] || 0;
    return lvl < def.maxLevel && money >= infraCost(def, lvl, costIndex);
  });
}

export interface InfraBonuses {
  capacity: number; speed: number; frequency: number; reliability: number;
  safety: number; satisfaction: number; expense: number;
}

export function infraBonuses(levels: Record<string, number>): InfraBonuses {
  const b: InfraBonuses = { capacity: 1, speed: 1, frequency: 1, reliability: 0, safety: 0, satisfaction: 0, expense: 1 };
  for (const def of INFRASTRUCTURE) {
    const lvl = levels[def.id] || 0;
    if (!lvl) continue;
    if (def.effect === 'capacity') b.capacity += def.perLevel * lvl;
    else if (def.effect === 'speed') b.speed += def.perLevel * lvl;
    else if (def.effect === 'frequency') b.frequency += def.perLevel * lvl;
    else if (def.effect === 'reliability') b.reliability += def.perLevel * lvl;
    else if (def.effect === 'safety') b.safety += def.perLevel * lvl;
    else if (def.effect === 'satisfaction') b.satisfaction += def.perLevel * lvl;
    else if (def.effect === 'expense') b.expense -= def.perLevel * lvl;
  }
  b.capacity = Math.min(b.capacity, 3);
  b.frequency = Math.min(b.frequency, 3);
  b.expense = Math.max(b.expense, 0.5);
  return b;
}

export function totalInfraLevels(levels: Record<string, number>): number {
  return Object.values(levels).reduce((a, b) => a + b, 0);
}
