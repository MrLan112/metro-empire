export type Lang = 'ru' | 'en';

export interface Localized {
  ru: string;
  en: string;
}

export interface CityIndexEntry {
  id: string;
  nameRu: string;
  nameEn: string;
  countryRu: string;
  countryEn: string;
  population: number;
  stations: number;
  lines: number;
  opened: string | null;
  completeness: 'verified' | 'partial' | 'incomplete';
  center: { lat: number; lon: number };
  attractions: number;
  costIndex: number;
  unlockCost: number;
}

export interface CityIndex {
  version: number;
  generated: string;
  attribution: string;
  cities: CityIndexEntry[];
}

export interface LineData {
  id: string;
  nameRu: string;
  nameEn: string;
  color: string;
  number?: string;
  colorVerified: boolean;
  stationIds: string[];
  segments: string[][];
}

export interface StationData {
  id: string;
  nameRu: string;
  nameEn: string;
  lat: number | null;
  lon: number | null;
  lines: string[];
  connections: string[];
  transfers: string[];
  demand: number;
  price: number;
  attractionIds: string[];
}

export interface AttractionData {
  id: string;
  nameRu: string;
  nameEn: string;
  lat: number;
  lon: number;
  category: string;
  sitelinks: number;
  nearestStation: string | null;
  distanceKm: number;
  baseRating: number;
  price: number;
  maintenance: number;
}

export interface CityData {
  id: string;
  nameRu: string;
  nameEn: string;
  countryRu: string;
  countryEn: string;
  countryId?: string;
  cityQid?: string;
  population: number;
  costIndex: number;
  center: { lat: number; lon: number };
  opened: string | null;
  status: string;
  completeness: 'verified' | 'partial' | 'incomplete';
  missing: string[];
  source: { dataset: string; url: string; license: string; collected: string; note: string };
  stats: { stations: number; lines: number; coordCoverage: number; adjacencyCoverage: number };
  lines: LineData[];
  stations: StationData[];
  attractions: AttractionData[];
}

export interface StationState {
  upgrades: Record<string, number>;
  condition: number;
  boughtAt: number;
}

export interface PlayerLine {
  id: string;
  name: string;
  color: string;
  stationIds: string[];
  trainIds: string[];
  fare: number;
  active: boolean;
  created: number;
  /** Real city line this player line was built from, when created automatically. */
  realLineId?: string;
}

export interface TrainInstance {
  id: string;
  modelId: string;
  lineId: string | null;
  condition: number;
}

export interface AttractionState {
  level: number;
  boughtAt: number;
}

export interface ActiveEvent {
  id: string;
  type: string;
  cityId: string;
  titleKey: string;
  createdAt: number;
  expiresAt: number;
  choices: string[];
  resolved: boolean;
  chosen?: string;
}

export interface CityStats {
  revenue: number;
  expenses: number;
  passengers: number;
  tourists: number;
  satisfaction: number;
  reputation: number;
  efficiency: number;
}

export interface HistoryPoint {
  t: number;
  revenue: number;
  expenses: number;
  passengers: number;
  satisfaction: number;
  money: number;
}

export interface CityState {
  unlocked: boolean;
  fare: number;
  owned: Record<string, StationState>;
  lines: PlayerLine[];
  trains: TrainInstance[];
  infrastructure: Record<string, number>;
  attractions: Record<string, AttractionState>;
  stats: CityStats;
  totals: { revenue: number; expenses: number; passengers: number; tourists: number };
  history: HistoryPoint[];
  modifiers: { demand: number; cost: number; revenue: number; satisfaction: number; until: number };
  events: ActiveEvent[];
  lastEventAt: number;
  foundedAt: number;
}

export interface GlobalStats {
  revenue: number;
  expenses: number;
  passengers: number;
  playSeconds: number;
  bestSatisfaction?: number;
  bestEfficiency?: number;
  history: HistoryPoint[];
}

export interface GameSettings {
  language: Lang;
  autosave: boolean;
  mapMode: 'schematic' | 'geo';
  lastSaveAt?: number;
  tutorialCollapsed?: boolean;
}

export interface GameState {
  version: number;
  createdAt: number;
  lastSeen: number;
  lastTick: number;
  money: number;
  researchPoints: number;
  prestige: number;
  research: Record<string, number>;
  currentCity: string | null;
  cities: Record<string, CityState>;
  settings: GameSettings;
  achievements: string[];
  global: GlobalStats;
  tutorialStep: number;
  log: { t: number; key: string; params?: Record<string, string | number> }[];
  checksum?: string;
}

export interface OfflineReport {
  awaySeconds: number;
  appliedSeconds: number;
  income: number;
  expenses: number;
  passengers: number;
  research: number;
  capped: boolean;
}

export interface GameContext {
  state: GameState;
  city: CityData;
  cityState: CityState;
}
