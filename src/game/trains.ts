export interface TrainModel {
  id: string;
  name: { ru: string; en: string };
  maker: { ru: string; en: string };
  year: number;
  generation: number;
  capacity: number;
  speed: number;
  comfort: number;
  energy: number;
  reliability: number;
  cost: number;
  maintenance: number;
  unlock: string | null;
}

export const TRAINS: TrainModel[] = [
  {
    id: 'legacy', year: 1976, generation: 1, capacity: 900, speed: 90, comfort: 3, energy: 7, reliability: 6,
    cost: 60000, maintenance: 80, unlock: null,
    name: { ru: '81-717 «Еж»', en: '81-717 "Yezh"' }, maker: { ru: 'Мытищинский завод', en: 'Mytishchi Plant' },
  },
  {
    id: 'classic', year: 2010, generation: 2, capacity: 1200, speed: 90, comfort: 7, energy: 5, reliability: 8,
    cost: 220000, maintenance: 150, unlock: 'trains-2',
    name: { ru: '81-765 «Москва»', en: '81-765 "Moskva"' }, maker: { ru: 'Метровагонмаш', en: 'Metrovagonmash' },
  },
  {
    id: 'metro-2010', year: 2005, generation: 2, capacity: 1100, speed: 100, comfort: 8, energy: 5, reliability: 8,
    cost: 260000, maintenance: 165, unlock: 'trains-3',
    name: { ru: 'Alstom Metropolis', en: 'Alstom Metropolis' }, maker: { ru: 'Alstom', en: 'Alstom' },
  },
  {
    id: 'inspiro', year: 2012, generation: 3, capacity: 1150, speed: 100, comfort: 8, energy: 4, reliability: 9,
    cost: 300000, maintenance: 175, unlock: 'trains-4',
    name: { ru: 'Siemens Inspiro', en: 'Siemens Inspiro' }, maker: { ru: 'Siemens Mobility', en: 'Siemens Mobility' },
  },
  {
    id: 'metropolis', year: 2019, generation: 3, capacity: 1300, speed: 110, comfort: 9, energy: 4, reliability: 9,
    cost: 360000, maintenance: 195, unlock: 'trains-5',
    name: { ru: 'Metropolis NG', en: 'Metropolis NG' }, maker: { ru: 'Alstom', en: 'Alstom' },
  },
  {
    id: 'atrain', year: 2014, generation: 3, capacity: 1250, speed: 120, comfort: 9, energy: 4, reliability: 9,
    cost: 390000, maintenance: 205, unlock: 'trains-6',
    name: { ru: 'Hitachi A-Train', en: 'Hitachi A-Train' }, maker: { ru: 'Hitachi Rail', en: 'Hitachi Rail' },
  },
  {
    id: 'movia', year: 2010, generation: 2, capacity: 1250, speed: 110, comfort: 8, energy: 5, reliability: 8,
    cost: 330000, maintenance: 185, unlock: 'trains-7',
    name: { ru: 'Bombardier Movia', en: 'Bombardier Movia' }, maker: { ru: 'Bombardier', en: 'Bombardier' },
  },
  {
    id: 'crrc', year: 2018, generation: 3, capacity: 1400, speed: 120, comfort: 8, energy: 5, reliability: 8,
    cost: 350000, maintenance: 190, unlock: 'rail-7',
    name: { ru: 'CRRC Type A', en: 'CRRC Type A' }, maker: { ru: 'CRRC', en: 'CRRC' },
  },
  {
    id: 'rotem', year: 2016, generation: 3, capacity: 1300, speed: 110, comfort: 8, energy: 4, reliability: 9,
    cost: 380000, maintenance: 200, unlock: 'automation-2',
    name: { ru: 'Hyundai Rotem', en: 'Hyundai Rotem' }, maker: { ru: 'Hyundai Rotem', en: 'Hyundai Rotem' },
  },
  {
    id: 'goa2', year: 2014, generation: 3, capacity: 1000, speed: 80, comfort: 9, energy: 3, reliability: 9,
    cost: 420000, maintenance: 210, unlock: 'automation-4',
    name: { ru: 'Siemens VAL 208', en: 'Siemens VAL 208' }, maker: { ru: 'Siemens Mobility', en: 'Siemens Mobility' },
  },
  {
    id: 'goa4', year: 2020, generation: 4, capacity: 1100, speed: 100, comfort: 9, energy: 3, reliability: 10,
    cost: 520000, maintenance: 235, unlock: 'automation-6',
    name: { ru: 'Driverless GoA4', en: 'Driverless GoA4' }, maker: { ru: 'Hitachi Rail', en: 'Hitachi Rail' },
  },
  {
    id: 'eco', year: 2022, generation: 4, capacity: 1250, speed: 100, comfort: 8, energy: 2, reliability: 9,
    cost: 460000, maintenance: 220, unlock: 'energy-5',
    name: { ru: 'EcoMetro Regen', en: 'EcoMetro Regen' }, maker: { ru: 'Stadler', en: 'Stadler' },
  },
  {
    id: 'lux', year: 2021, generation: 4, capacity: 1200, speed: 110, comfort: 10, energy: 4, reliability: 9,
    cost: 480000, maintenance: 230, unlock: 'service-5',
    name: { ru: 'Comfort Line', en: 'Comfort Line' }, maker: { ru: 'CAF', en: 'CAF' },
  },
  {
    id: 'ai-train', year: 2025, generation: 5, capacity: 1350, speed: 130, comfort: 10, energy: 3, reliability: 10,
    cost: 620000, maintenance: 260, unlock: 'ai-6',
    name: { ru: 'Neural Shuttle', en: 'Neural Shuttle' }, maker: { ru: 'Metro Empire Labs', en: 'Metro Empire Labs' },
  },
  {
    id: 'nextgen', year: 2030, generation: 5, capacity: 1500, speed: 140, comfort: 10, energy: 2, reliability: 10,
    cost: 780000, maintenance: 300, unlock: 'trains-8',
    name: { ru: 'NextGen 2030', en: 'NextGen 2030' }, maker: { ru: 'Metro Empire Labs', en: 'Metro Empire Labs' },
  },
];

export const TRAIN_MAP = new Map(TRAINS.map(t => [t.id, t]));

export function trainCapacityPerHour(modelId: string, reliabilityBonus: number, freqBonus: number): number {
  const m = TRAIN_MAP.get(modelId);
  if (!m) return 0;
  return Math.round(m.capacity * 1.15 * (1 + reliabilityBonus) * (1 + freqBonus));
}
