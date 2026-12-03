import type { CityData, CityState } from '../../core/types';
import { getLang, t, loc } from '../../i18n/i18n';
import { esc, money, num, int, pct, cityName, countryName } from '../dom';
import { icon } from '../icons';
import type { CityIndexEntry } from '../../core/types';
import { pluralCount } from '../../core/format';

export function renderOnboarding(
  index: CityIndexEntry[],
  query: string,
  selectedCity: CityData | null,
  selectedPair: [string, string] | null,
): string {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? index.filter(c =>
        c.nameRu.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q) ||
        c.countryRu.toLowerCase().includes(q) || c.countryEn.toLowerCase().includes(q))
    : index;
  const shown = filtered.slice(0, 60);
  const totalStations = index.reduce((n, c) => n + c.stations, 0);
  const countries = new Set(index.map(c => c.countryEn)).size;

  const langBtn = (lang: 'ru' | 'en', label: string): string =>
    `<button class="btn sm ${getLang() === lang ? '' : 'secondary'}" data-action="set-lang" data-lang="${lang}">${label}</button>`;

  const head = `<header class="onboard-head">
    <div class="brand" style="border:0;padding:0;height:auto">
      <div class="brand-mark">ME</div>
      <div><span class="brand-name">${esc(t('app.name'))}</span><span class="brand-sub">${esc(t('app.tagline'))}</span></div>
    </div>
    <div class="lang">${langBtn('ru', 'Русский')}${langBtn('en', 'English')}</div>
  </header>`;

  if (selectedCity) {
    const pairs = startPairs(selectedCity);
    const pairButtons = pairs.map(([a, b]) => {
      const stA = selectedCity.stations.find(s => s.id === a)!;
      const stB = selectedCity.stations.find(s => s.id === b)!;
      const active = selectedPair && selectedPair[0] === a && selectedPair[1] === b;
      return `<button class="pair-btn" data-action="onboard-pair" data-a="${esc(a)}" data-b="${esc(b)}" style="${active ? 'border-color:var(--accent);background:var(--accent-soft)' : ''}">
        <span class="icon" style="color:var(--accent)">${icon('pin', 16)}</span>
        <span>${esc(loc(stA.nameRu, stA.nameEn))}</span>
        <span class="arrow">${icon('arrow', 14)}</span>
        <span>${esc(loc(stB.nameRu, stB.nameEn))}</span>
        <span class="meta">${icon('users', 13)} ${int(Math.round(stA.demand + stB.demand))}</span>
      </button>`;
    }).join('');

    const body = `<div class="onboard-body">
      <div class="row mb16">
        <button class="btn ghost sm" data-action="onboard-back">${icon('chevron', 15)} ${esc(t('common.back'))}</button>
      </div>
      <div class="onboard-hero">
        <div>
          <span class="chip accent mb8">${icon('pin', 13)} ${esc(loc(selectedCity.countryRu, selectedCity.countryEn))}</span>
          <h1>${esc(loc(selectedCity.nameRu, selectedCity.nameEn))}</h1>
          <p>${esc(t('onboarding.pairHint'))}</p>
        </div>
        <div class="onboard-stats">
          <div class="stat"><span>${esc(t('onboarding.population'))}</span><b>${num(selectedCity.population)}</b></div>
          <div class="stat"><span>${esc(t('onboarding.stations'))}</span><b>${int(selectedCity.stats.stations)}</b></div>
          <div class="stat"><span>${esc(t('onboarding.lines'))}</span><b>${int(selectedCity.stats.lines)}</b></div>
          <div class="stat"><span>${esc(t('common.opened'))}</span><b>${selectedCity.opened || '—'}</b></div>
          <div class="stat"><span>${esc(t('common.dataQuality'))}</span><b>${esc(t('completeness.' + selectedCity.completeness))}</b></div>
        </div>
      </div>
      <div class="grid two mt16" style="align-items:start">
        <section class="panel">
          <div class="panel-head"><h2>${esc(t('onboarding.choosePair'))}</h2><span class="hint">${int(pairs.length)}</span></div>
          <div class="panel-body"><div class="pair-list">${pairButtons || `<p class="muted small">${esc(t('stations.noStations'))}</p>`}</div></div>
        </section>
        <section class="panel">
          <div class="panel-head"><h2>${esc(t('onboarding.network'))}</h2></div>
          <div class="panel-body">
            <div class="stack">
              ${selectedCity.lines.slice(0, 12).map(l => `<div class="row"><span class="line-badge" style="background:${esc(l.color)};height:22px"></span><span class="grow small">${esc(loc(l.nameRu, l.nameEn))}</span><span class="small mono muted">${int(l.stationIds.length)}</span></div>`).join('')}
            </div>
            <p class="muted small mt12">${esc(t('onboarding.dataNote'))}</p>
            <p class="muted small mt8">${esc(t('onboarding.freeStart'))}: ${int(120000)} ₡</p>
          </div>
        </section>
      </div>
      <div class="row mt24" style="justify-content:flex-end">
        <button class="btn" data-action="onboarding-start" ${selectedPair ? '' : 'disabled'}>${icon('play', 17)} ${esc(t('onboarding.begin'))}</button>
      </div>
    </div>`;
    return `<div class="onboard">${head}${body}</div>`;
  }

  const cards = shown.map(c => `<button class="city-card" data-action="onboard-city" data-city="${esc(c.id)}">
    <span class="country">${esc(getLang() === 'ru' ? c.countryRu : c.countryEn)}</span>
    <b>${esc(getLang() === 'ru' ? c.nameRu : c.nameEn)}</b>
    <div class="nums">
      <span>${esc(pluralCount(c.stations, getLang(), ['станция', 'станции', 'станций'], ['station', 'stations']))}</span>
      <span>${esc(pluralCount(c.lines, getLang(), ['линия', 'линии', 'линий'], ['line', 'lines']))}</span>
      ${c.opened ? `<span>${esc(c.opened)}</span>` : ''}
    </div>
    <span class="quality">${esc(t('completeness.' + c.completeness))} · ${esc(num(c.population))}</span>
  </button>`).join('');

  return `<div class="onboard">${head}
    <div class="onboard-body">
      <div class="onboard-hero">
        <div>
          <h1>${esc(t('onboarding.title'))}</h1>
          <p>${esc(t('onboarding.subtitle'))}</p>
        </div>
        <div class="onboard-stats">
          <div class="stat"><span>${esc(t('common.cities'))}</span><b>${int(index.length)}</b></div>
          <div class="stat"><span>${esc(t('common.stations'))}</span><b>${int(totalStations)}</b></div>
          <div class="stat"><span>${esc(t('onboarding.country'))}</span><b>${int(countries)}</b></div>
        </div>
      </div>
      <div class="toolbar">
        <div class="search-wrap grow">
          ${icon('search', 16)}
          <input id="city-search" class="input" type="search" placeholder="${esc(t('onboarding.searchCity'))}" value="${esc(query)}" autocomplete="off">
        </div>
      </div>
      <div class="city-grid">${cards || `<p class="muted">${esc(t('onboarding.noResults'))}</p>`}</div>
      <p class="muted small mt24">${esc(t('onboarding.dataNote'))}</p>
    </div>
  </div>`;
}

export function startPairs(city: CityData): [string, string][] {
  const byId = new Map(city.stations.map(s => [s.id, s]));
  const pairs: { a: string; b: string; score: number }[] = [];
  for (const s of city.stations) {
    for (const c of s.connections) {
      if (s.id >= c) continue;
      const o = byId.get(c);
      if (!o) continue;
      const score = s.demand + o.demand + (s.lines.length > 1 ? 400 : 0) + (o.lines.length > 1 ? 400 : 0);
      pairs.push({ a: s.id, b: c, score });
    }
  }
  pairs.sort((x, y) => y.score - x.score);
  const usedStations = new Set<string>();
  const out: [string, string][] = [];
  for (const p of pairs) {
    if (usedStations.has(p.a) || usedStations.has(p.b)) continue;
    out.push([p.a, p.b]);
    usedStations.add(p.a);
    usedStations.add(p.b);
    if (out.length >= 3) break;
  }
  return out.length ? out : pairs.slice(0, 3).map(p => [p.a, p.b]);
}
