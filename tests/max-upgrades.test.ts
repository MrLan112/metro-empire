import { describe, expect, it } from 'vitest';
import type { CityData } from '../src/core/types';
import { createCityState, createInitialState } from '../src/storage/save';
import {
  maxAttraction, maxInfrastructure, maxResearch, maxUpgradeStation,
} from '../src/game/actions';
import { hasAffordableUpgrade, UPGRADE_MAP } from '../src/game/upgrades';
import { hasAffordableResearch, RESEARCH } from '../src/game/research';
import { hasAffordableInfrastructure, INFRA_MAP } from '../src/game/infrastructure';
import { hasAffordableAttractionUpgrade } from '../src/game/attractions';

const city: CityData = {
  id: 'test',
  nameRu: 'Тест',
  nameEn: 'Test',
  countryRu: 'Тест',
  countryEn: 'Test',
  population: 1_000_000,
  costIndex: 1,
  center: { lat: 0, lon: 0 },
  opened: null,
  status: 'test',
  completeness: 'verified',
  missing: [],
  source: { dataset: 'test', url: '', license: 'test', collected: '', note: '' },
  stats: { stations: 1, lines: 0, coordCoverage: 1, adjacencyCoverage: 1 },
  lines: [],
  stations: [{
    id: 's1', nameRu: 'Станция', nameEn: 'Station', lat: 0, lon: 0,
    lines: [], connections: [], transfers: [], demand: 1000, price: 100000, attractionIds: ['a1'],
  }],
  attractions: [{
    id: 'a1', nameRu: 'Музей', nameEn: 'Museum', lat: 0, lon: 0, category: 'museum',
    sitelinks: 10, nearestStation: 's1', distanceKm: 0.5, baseRating: 4, price: 50000, maintenance: 100,
  }],
};

function setup() {
  const state = createInitialState('ru');
  state.currentCity = city.id;
  const cs = createCityState();
  cs.owned.s1 = { upgrades: {}, condition: 100, boughtAt: Date.now() };
  cs.attractions.a1 = { level: 1, boughtAt: Date.now() };
  state.cities[city.id] = cs;
  return { state, cs };
}

describe('max upgrade actions', () => {
  it('spends the station wallet until no upgrade is affordable', () => {
    const { state, cs } = setup();
    state.money = 100_000;
    const res = maxUpgradeStation(state, city, cs, 's1');
    expect(res.ok).toBe(true);
    const total = Object.values(cs.owned.s1.upgrades).reduce((a, b) => a + b, 0);
    expect(total).toBe(res.params?.count);
    expect(hasAffordableUpgrade(cs.owned.s1.upgrades, state.research, city.costIndex, state.money)).toBe(false);
    expect(state.money).toBeLessThan(100_000);
  });

  it('can max one station upgrade without touching the others', () => {
    const { state, cs } = setup();
    state.money = 100_000;
    const res = maxUpgradeStation(state, city, cs, 's1', 'capacity');
    expect(res.ok).toBe(true);
    expect(cs.owned.s1.upgrades.capacity).toBeGreaterThan(0);
    expect(Object.keys(cs.owned.s1.upgrades)).toEqual(['capacity']);
    expect(hasAffordableUpgrade(cs.owned.s1.upgrades, state.research, city.costIndex, state.money, [UPGRADE_MAP.get('capacity')!])).toBe(false);
  });

  it('stops at a research gate', () => {
    const { state, cs } = setup();
    cs.owned.s1.upgrades.capacity = 20;
    state.money = 1_000_000;
    const res = maxUpgradeStation(state, city, cs, 's1', 'capacity');
    expect(res.ok).toBe(false);
    expect(res.key).toBe('max.gated');
    expect(state.money).toBe(1_000_000);
  });

  it('spends all research points across the tree', () => {
    const { state } = setup();
    state.researchPoints = 500;
    const res = maxResearch(state);
    expect(res.ok).toBe(true);
    const total = Object.values(state.research).reduce((a, b) => a + b, 0);
    expect(total).toBe(res.params?.count);
    expect(hasAffordableResearch(state.research, state.researchPoints)).toBe(false);
    expect(state.researchPoints).toBeLessThan(500);
  });

  it('limits research max to a category or one technology', () => {
    const { state } = setup();
    state.researchPoints = 500;
    expect(maxResearch(state, undefined, 'rail').ok).toBe(true);
    const nonRail = Object.entries(state.research).filter(([id]) => !id.startsWith('rail-'));
    expect(nonRail).toHaveLength(0);

    const { state: state2 } = setup();
    state2.researchPoints = 500;
    expect(maxResearch(state2, 'rail-1').ok).toBe(true);
    expect(Object.keys(state2.research)).toEqual(['rail-1']);
  });

  it('spends all money on infrastructure and respects item scope', () => {
    const { state, cs } = setup();
    state.money = 100_000;
    expect(maxInfrastructure(state, city, cs).ok).toBe(true);
    expect(hasAffordableInfrastructure(cs.infrastructure, city.costIndex, state.money)).toBe(false);

    const { state: state2, cs: cs2 } = setup();
    state2.money = 100_000;
    expect(maxInfrastructure(state2, city, cs2, 'tunnels').ok).toBe(true);
    expect(Object.keys(cs2.infrastructure)).toEqual(['tunnels']);
    expect(hasAffordableInfrastructure(cs2.infrastructure, city.costIndex, state2.money, [INFRA_MAP.get('tunnels')!])).toBe(false);
  });

  it('develops attractions up to level 10 and stops when broke', () => {
    const { state, cs } = setup();
    state.money = 10_000_000;
    expect(maxAttraction(state, city, cs).ok).toBe(true);
    expect(cs.attractions.a1.level).toBe(10);
    expect(hasAffordableAttractionUpgrade(cs.attractions, city.attractions, state.money)).toBe(false);

    const { state: state2, cs: cs2 } = setup();
    state2.money = 0;
    const res = maxAttraction(state2, city, cs2);
    expect(res.ok).toBe(false);
    expect(res.key).toBe('common.notEnoughMoney');
  });
});
