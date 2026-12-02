import type { CityState, GameState, Lang } from '../core/types';
import { hashString } from '../core/format';
import { idbGet, idbPut } from './db';

export const SAVE_VERSION = 1;
const KEY_MAIN = 'save:main';
const KEY_BACKUP = 'save:backup';
const KEY_META = 'save:meta';

export function createCityState(): CityState {
  return {
    unlocked: true,
    fare: 1,
    owned: {},
    lines: [],
    trains: [],
    infrastructure: {},
    attractions: {},
    stats: { revenue: 0, expenses: 0, passengers: 0, tourists: 0, satisfaction: 0, reputation: 0, efficiency: 0 },
    totals: { revenue: 0, expenses: 0, passengers: 0, tourists: 0 },
    history: [],
    modifiers: { demand: 1, cost: 1, revenue: 1, satisfaction: 0, until: 0 },
    events: [],
    lastEventAt: Date.now(),
    foundedAt: Date.now(),
  };
}

export function createInitialState(lang: Lang): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    createdAt: now,
    lastSeen: now,
    lastTick: now,
    money: 260000,
    researchPoints: 0,
    prestige: 0,
    research: {},
    currentCity: null,
    cities: {},
    settings: { language: lang, autosave: true, mapMode: 'schematic', tutorialCollapsed: false },
    achievements: [],
    global: { revenue: 0, expenses: 0, passengers: 0, playSeconds: 0, bestSatisfaction: 0, bestEfficiency: 0, history: [] },
    tutorialStep: 0,
    log: [],
  };
}

export function withChecksum(state: GameState): GameState {
  const copy: GameState = { ...state, checksum: undefined };
  copy.checksum = hashString(JSON.stringify(copy)).toString(16);
  return copy;
}

export function verifyChecksum(state: GameState): boolean {
  if (!state.checksum) return true;
  const copy: GameState = { ...state, checksum: undefined };
  return hashString(JSON.stringify(copy)).toString(16) === state.checksum;
}

export function serialize(state: GameState): string {
  return JSON.stringify(withChecksum(state));
}

export function validateState(raw: unknown): raw is GameState {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Partial<GameState>;
  if (typeof s.version !== 'number') return false;
  if (typeof s.money !== 'number' || !Number.isFinite(s.money)) return false;
  if (typeof s.createdAt !== 'number') return false;
  if (!s.cities || typeof s.cities !== 'object') return false;
  if (!s.settings || typeof s.settings !== 'object') return false;
  if (!s.global || typeof s.global !== 'object') return false;
  if (!Array.isArray(s.achievements)) return false;
  return true;
}

export function migrate(state: GameState): GameState {
  let s = state;
  if (s.version < 1) {
    s.version = 1;
  }
  s.settings = { language: s.settings?.language === 'en' ? 'en' : 'ru', autosave: s.settings?.autosave !== false, mapMode: s.settings?.mapMode === 'geo' ? 'geo' : 'schematic', tutorialCollapsed: s.settings?.tutorialCollapsed === true, lastSaveAt: s.settings?.lastSaveAt };
  const step = Number(s.tutorialStep);
  s.tutorialStep = step === 99 ? 99 : Number.isFinite(step) ? Math.max(0, Math.min(5, Math.floor(step))) : 0;
  s.global.bestSatisfaction = s.global.bestSatisfaction || 0;
  s.global.bestEfficiency = s.global.bestEfficiency || 0;
  s.log = Array.isArray(s.log) ? s.log.slice(-100) : [];
  for (const cs of Object.values(s.cities)) {
    cs.modifiers = cs.modifiers || { demand: 1, cost: 1, revenue: 1, satisfaction: 0, until: 0 };
    cs.modifiers.satisfaction = cs.modifiers.satisfaction || 0;
    cs.events = Array.isArray(cs.events) ? cs.events : [];
    cs.history = Array.isArray(cs.history) ? cs.history : [];
    cs.stats = cs.stats || { revenue: 0, expenses: 0, passengers: 0, tourists: 0, satisfaction: 0, reputation: 0, efficiency: 0 };
    cs.totals = cs.totals || { revenue: 0, expenses: 0, passengers: 0, tourists: 0 };
    cs.lines = Array.isArray(cs.lines) ? cs.lines : [];
    cs.trains = Array.isArray(cs.trains) ? cs.trains : [];
    cs.owned = cs.owned && typeof cs.owned === 'object' ? cs.owned : {};
    for (const line of cs.lines) {
      line.stationIds = Array.isArray(line.stationIds) ? line.stationIds : [];
      line.trainIds = Array.isArray(line.trainIds) ? line.trainIds : [];
      line.active = line.active !== false;
      line.fare = line.fare || 1;
      line.realLineId = typeof line.realLineId === 'string' ? line.realLineId : undefined;
    }
    for (const t of cs.trains) if (typeof t.condition !== 'number') t.condition = 100;
    for (const st of Object.values(cs.owned)) if (typeof st.condition !== 'number') st.condition = 100;
  }
  s.version = SAVE_VERSION;
  return s;
}

export async function saveGame(state: GameState): Promise<boolean> {
  const current = await idbGet<{ data: string }>(KEY_MAIN);
  if (current?.data) await idbPut(KEY_BACKUP, { data: current.data, at: Date.now() });
  const ok = await idbPut(KEY_MAIN, { data: serialize(state), at: Date.now() });
  if (ok) await idbPut(KEY_META, { lastSave: Date.now(), version: SAVE_VERSION });
  return ok;
}

export async function loadGame(): Promise<GameState | null> {
  const rec = await idbGet<{ data: string }>(KEY_MAIN);
  if (!rec?.data) return null;
  try {
    const parsed = JSON.parse(rec.data);
    if (!validateState(parsed)) return null;
    const state = migrate(parsed);
    if (!verifyChecksum(state)) {
      console.warn('Save checksum mismatch; loading anyway');
    }
    return state;
  } catch (e) {
    console.error('Failed to parse save', e);
    const backup = await idbGet<{ data: string }>(KEY_BACKUP);
    if (backup?.data) {
      try {
        const parsed = JSON.parse(backup.data);
        if (validateState(parsed)) return migrate(parsed);
      } catch { /* ignore */ }
    }
    return null;
  }
}

export async function loadBackup(): Promise<GameState | null> {
  const rec = await idbGet<{ data: string }>(KEY_BACKUP);
  if (!rec?.data) return null;
  try {
    const parsed = JSON.parse(rec.data);
    if (!validateState(parsed)) return null;
    return migrate(parsed);
  } catch { return null; }
}

export async function deleteSave(): Promise<void> {
  await idbPut(KEY_MAIN, { data: '', at: 0 });
}

export async function lastSaveTime(): Promise<number | null> {
  const meta = await idbGet<{ lastSave: number }>(KEY_META);
  return meta?.lastSave || null;
}

export function downloadSave(state: GameState): void {
  const blob = new Blob([serialize(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  a.href = url;
  a.download = `metro-empire-save-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function parseImport(file: File): Promise<GameState> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!validateState(parsed)) throw new Error('invalid-save');
  return migrate(parsed);
}
