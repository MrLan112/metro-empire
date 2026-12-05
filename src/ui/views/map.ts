import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, num, pct, stationName, lineName, statusOf, progress, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityData, CityState, PlayerLine, StationData } from '../../core/types';
import { layoutCity } from '../../maps/layout';
import { UPGRADES, upgradeCost, upgradeGate, hasAffordableUpgrade } from '../../game/upgrades';
import type { CityMetrics } from '../../game/economy';
import { stationPrice } from '../../game/economy';
import { pluralCount } from '../../core/format';
import { renderMapTrains } from '../map-trains';

const MEDALS = ['#B02A37', '#2F5D8A', '#0B5D7A'];

export function renderMap(s: Store, metrics: CityMetrics): string {
  const { state, ui } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const mode = state.settings.mapMode;
  const pos = layoutCity(city, mode);
  const sel = ui.selectedStation;
  const selected = sel ? city.stations.find(x => x.id === sel) : null;

  const canvas = renderSvg(city, cs, pos, mode, sel);

  const legend = `<div class="map-legend">
    <span><i class="owned"></i>${esc(t('map.owned'))}</span>
    <span><i class="available"></i>${esc(t('map.available'))}</span>
    <span><i class="locked"></i>${esc(t('map.locked'))}</span>
    <span><i class="ring"></i>${esc(t('map.interchange'))}</span>
    <span>${icon('route', 13)} ${esc(t('map.playerLines'))}</span>
  </div>`;

  const panel = selected ? renderStationPanel(city, cs, selected, metrics, state.research, state.money) : renderStationList(city, cs, metrics);
  const sheetOpen = !!selected || ui.sheetOpen;

  return `
    <div class="page-head">
      <div><h1>${esc(t('map.title'))}</h1><p>${esc(getLang() === 'ru' ? city.nameRu : city.nameEn)} · ${esc(pluralCount(city.stations.length, getLang(), ['станция', 'станции', 'станций'], ['station', 'stations']))} · ${pct(city.stats.coordCoverage)} ${esc(t('common.dataQuality')).toLowerCase()}</p></div>
    </div>
    <div class="grid side">
      <div class="map-shell">
        <div class="map-toolbar">
          <div class="seg">
            <button class="${mode === 'schematic' ? 'active' : ''}" data-action="map-mode" data-mode="schematic">${esc(t('map.schematic'))}</button>
            <button class="${mode === 'geo' ? 'active' : ''}" data-action="map-mode" data-mode="geo">${esc(t('map.geo'))}</button>
          </div>
          <span class="spacer"></span>
          <button class="icon-btn" data-action="map-zoom" data-dir="1" aria-label="${esc(t('map.zoomIn'))}">${icon('plus', 17)}</button>
          <button class="icon-btn" data-action="map-zoom" data-dir="-1" aria-label="${esc(t('map.zoomOut'))}">${icon('minus', 17)}</button>
          <button class="icon-btn" data-action="map-reset" aria-label="${esc(t('map.reset'))}">${icon('refresh', 17)}</button>
        </div>
        <div class="map-canvas" id="map-canvas" data-city="${esc(city.id)}">
          ${canvas}
          <div class="map-hint">${esc(t('map.hint'))} ${esc(t('map.zoomHint'))}</div>
        </div>
        ${legend}
      </div>
      <div class="station-panel panel${sheetOpen ? ' open' : ''}" id="station-panel">
        ${panel}
      </div>
    </div>`;
}

function renderSvg(city: CityData, cs: CityState, pos: Map<string, { x: number; y: number }>, mode: 'schematic' | 'geo', sel: string | null): string {
  const lang = getLang();
  const parts: string[] = [];

  // draw city lines (real network)
  for (const line of city.lines) {
    for (const seg of line.segments) {
      const pts = seg.map(id => pos.get(id)).filter(Boolean) as { x: number; y: number }[];
      if (pts.length < 2) continue;
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const owned = seg.filter(id => cs.owned[id]).length / seg.length;
      const opacity = owned > 0 ? 0.85 : 0.28;
      parts.push(`<path d="${d}" fill="none" stroke="${escapeAttr(line.color)}" stroke-width="${mode === 'geo' ? 3 : 5}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`);
    }
  }

  // player lines on top
  for (const pl of cs.lines) {
    const pts = pl.stationIds.map(id => pos.get(id)).filter(Boolean) as { x: number; y: number }[];
    if (pts.length < 2) continue;
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    parts.push(`<path d="${d}" fill="none" stroke="#10161d" stroke-width="${mode === 'geo' ? 7 : 9}" stroke-linecap="round" stroke-linejoin="round" opacity="0.16"/>`);
    parts.push(`<path d="${d}" fill="none" stroke="${escapeAttr(pl.color)}" stroke-width="${mode === 'geo' ? 4.5 : 6}" stroke-linecap="round" stroke-linejoin="round"/>`);
  }

  // stations
  for (const st of city.stations) {
    const p = pos.get(st.id);
    if (!p) continue;
    const status = statusOf(city, cs, st.id);
    const interchange = st.lines.length > 1;
    const isSel = sel === st.id;
    let r = 4.5, fill = '#aeb8c1', stroke = '#ffffff', sw = 1.5;
    if (status === 'owned') { r = 6; fill = '#0b5d7a'; }
    else if (status === 'available') { r = 5.5; fill = '#c2410c'; }
    if (interchange) { fill = '#ffffff'; stroke = '#10161d'; sw = 2.5; if (status === 'owned') stroke = '#0b5d7a'; else if (status === 'available') stroke = '#c2410c'; }
    if (isSel) parts.push(`<circle cx="${p.x}" cy="${p.y}" r="13" fill="none" stroke="#10161d" stroke-width="1.5" opacity="0.55"/>`);
    parts.push(`<g class="station-node" data-action="select-station" data-id="${escapeAttr(st.id)}" tabindex="0" role="button" aria-label="${escapeAttr(stationName(st))}">
      <circle class="hit" cx="${p.x}" cy="${p.y}" r="14" fill="transparent"/>
      <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
    </g>`);
  }

  // Termini of active player lines are always labelled; the full set appears
  // after zooming in, so a fully built city stays readable at a glance.
  const keyIds = new Set<string>();
  if (sel) keyIds.add(sel);
  const activeLines = cs.lines
    .filter(l => l.active && l.trainIds.length > 0 && l.stationIds.length > 1)
    .sort((a, b) => b.trainIds.length - a.trainIds.length);
  for (const line of activeLines) {
    if (keyIds.size >= 16) break;
    keyIds.add(line.stationIds[0]);
    keyIds.add(line.stationIds[line.stationIds.length - 1]);
  }
  const labelParts: string[] = [];
  const keyLabelParts: string[] = [];
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const mobileLabels = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 860px)').matches;
  const labelScale = mobileLabels ? 1.45 : 1;

  const ordered = [...city.stations]
    .filter(st => cs.owned[st.id] || st.id === sel)
    .sort((a, b) => {
      const rank = (st: StationData): number => st.id === sel ? 0 : keyIds.has(st.id) ? 1 : 2;
      return rank(a) - rank(b) || b.demand - a.demand;
    });

  for (const st of ordered) {
    const p = pos.get(st.id);
    if (!p) continue;
    const key = keyIds.has(st.id);
    const text = stationName(st);
    const fontSize = key ? 12.5 : 11;
    const x = p.x + 11;
    const y = p.y + 4 - fontSize * labelScale;
    const w = Math.max(18, text.length * fontSize * 0.56 * labelScale) + 2;
    const h = fontSize * labelScale + 3;
    const collides = placed.some(r => !(x > r.x + r.w || x + w < r.x || y > r.y + r.h || y + h < r.y));
    // The selected station is always labelled; everything else is decluttered.
    if (collides && st.id !== sel) continue;
    placed.push({ x, y, w, h });
    const markup = `<text x="${x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" font-size="${fontSize}" fill="#10161d" paint-order="stroke" stroke="#f8fafb" stroke-width="3" stroke-linejoin="round">${escapeText(text)}</text>`;
    if (key) keyLabelParts.push(markup);
    else labelParts.push(markup);
  }

  const trains = renderMapTrains(cs, pos);

  return `<svg viewBox="0 0 1000 700" id="map-svg" role="img" aria-label="${escapeAttr(city.nameEn)}">
    <defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#dfe5ea" stroke-width="1"/></pattern></defs>
    <rect width="1000" height="700" fill="#f8fafb"/>
    <rect width="1000" height="700" fill="url(#grid)" opacity="0.75"/>
    <g id="map-layers">
      <g id="map-lines">${parts.join('')}</g>
      <g id="map-trains">${trains}</g>
      <g id="map-labels">${labelParts.join('')}</g>
      <g id="map-key-labels">${keyLabelParts.join('')}</g>
    </g>
  </svg>`;
}

function renderStationPanel(city: CityData, cs: CityState, st: StationData, metrics: CityMetrics, research: Record<string, number>, balance: number): string {
  const status = statusOf(city, cs, st.id);
  const own = cs.owned[st.id];
  const m = metrics.stationMetrics.get(st.id);
  const lines = city.lines.filter(l => st.lines.includes(l.id));
  const price = stationPrice(city, cs, st, status);
  const lang = getLang();

  const header = `<div class="station-title">
    <div class="row"><span class="chip ${status === 'owned' ? 'accent' : status === 'available' ? 'signal' : ''}">${esc(t('common.' + status))}</span></div>
    <h2 class="mt8">${esc(stationName(st))}</h2>
    <div class="sub">${st.lat != null ? `${st.lat.toFixed(4)}, ${st.lon!.toFixed(4)}` : esc(t('map.noCoords'))}</div>
    <div class="station-lines">${lines.length ? lines.map(l => `<span class="line-chip"><i style="background:${esc(l.color)}"></i>${esc(lineName(l))}</span>`).join('') : `<span class="small muted">—</span>`}</div>
  </div>`;

  const stats = `<div class="panel-body" style="padding-top:12px">
    <dl class="kv">
      <dt>${esc(t('stations.demand'))}</dt><dd>${int(st.demand)}</dd>
      <dt>${esc(t('map.connections'))}</dt><dd>${int(st.connections.length)}</dd>
      <dt>${esc(t('map.transfers'))}</dt><dd>${int(st.transfers.length)}</dd>
      ${m ? `<dt>${esc(t('common.passengers'))}</dt><dd>${int(m.served)} ${esc(t('common.people'))}/${esc(t('common.hour'))}</dd>` : ''}
      ${m ? `<dt>${esc(t('common.income'))}</dt><dd>${money(m.revenue)}/${esc(t('common.hour'))}</dd>` : ''}
      ${own ? `<dt>${esc(t('stations.condition'))}</dt><dd>${pct(own.condition)}</dd>` : ''}
    </dl>
    ${m && m.onLine ? `<div class="mt12">${progress(m.capacity ? (m.served / m.capacity) * 100 : 0)}<div class="small muted mt8">${int(m.served)} / ${int(m.capacity)} ${esc(t('common.people'))}</div></div>` : ''}
  </div>`;

  let actions = '';
  if (status === 'available') {
    actions = `<button class="btn block" data-action="buy-station" data-id="${escapeAttr(st.id)}">${icon('pin', 17)} ${esc(t('stations.buyFor'))} ${money(price)}</button>`;
  } else if (status === 'locked') {
    actions = `<p class="small muted">${esc(t('stations.connectionHint'))}</p>
      <button class="btn block" data-action="buy-station" data-id="${escapeAttr(st.id)}">${icon('plug', 17)} ${esc(t('stations.buyConnection'))} ${money(price)}</button>`;
  } else if (status === 'owned') {
    const canMax = hasAffordableUpgrade(own?.upgrades, research, city.costIndex, balance);
    const upgradeRows = UPGRADES.slice(0, 6).map(def => {
      const lvl = own?.upgrades[def.id] || 0;
      const maxed = lvl >= def.maxLevel;
      const gate = upgradeGate(def, lvl, research);
      const cost = upgradeCost(def, lvl, city.costIndex);
      const canBuy = !maxed && !gate && balance >= cost;
      const right = maxed
        ? `<span class="chip ok">${esc(t('common.max'))}</span>`
        : gate
          ? `<span class="chip warn">${esc(t('stations.gate'))}</span>`
          : `<button class="btn sm secondary" data-action="buy-upgrade" data-station="${escapeAttr(st.id)}" data-upgrade="${def.id}" ${canBuy ? '' : 'disabled'}>${money(cost)}</button>
             <button class="btn sm ghost" data-action="max-upgrade" data-station="${escapeAttr(st.id)}" data-upgrade="${def.id}" title="${esc(t('max.hint'))}" ${canBuy ? '' : 'disabled'}>${esc(t('max.short'))}</button>`;
      return `<div class="row" style="justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)">
        <span class="small">${icon(def.icon, 14)} ${esc(lang === 'ru' ? def.name.ru : def.name.en)}</span>
        <span class="row" style="gap:5px;justify-content:flex-end;flex-wrap:wrap"><span class="mono small">${lvl} ${esc(t('stations.levelShort'))}</span>${right}</span>
      </div>`;
    }).join('');
    actions = `<div class="mt8">
      <button class="btn sm block" data-action="max-upgrade" data-station="${escapeAttr(st.id)}" title="${esc(t('max.hint'))}" ${canMax ? '' : 'disabled'}>${icon('bolt', 15)} ${esc(t('max.upgrade'))}</button>
      <div class="small muted mb8 mt12">${esc(t('stations.upgrades'))}</div>${upgradeRows}
      <a class="btn ghost sm block mt8" href="#/stations" data-action="go" data-route="stations">${esc(t('common.details'))} ${icon('chevron', 14)}</a></div>`;
  }

  return `<div class="panel-head"><h2>${esc(t('map.station'))}</h2><span class="grow"></span><button class="icon-btn" data-action="close-station" aria-label="${esc(t('common.close'))}">${icon('close', 17)}</button></div>
    <div class="station-scroll">${header}${stats}<div class="station-actions">${actions}</div></div>`;
}

function renderStationList(city: CityData, cs: CityState, metrics: CityMetrics): string {
  const rows = city.stations
    .map(s => ({ s, st: statusOf(city, cs, s.id) }))
    .filter(x => x.st !== 'locked')
    .sort((a, b) => (a.st === 'owned' ? 0 : 1) - (b.st === 'owned' ? 0 : 1) || b.s.demand - a.s.demand)
    .slice(0, 24)
    .map(({ s, st }) => {
      return `<tr data-action="select-station" data-id="${escapeAttr(s.id)}" style="cursor:pointer">
        <td class="name">${esc(stationName(s))}</td>
        <td class="num">${int(s.demand)}</td>
        <td class="right"><span class="chip ${st === 'owned' ? 'accent' : 'signal'}">${esc(t('common.' + st))}</span></td>
      </tr>`;
    }).join('');

  return `<div class="panel-head"><button class="sheet-toggle" data-action="toggle-sheet" aria-label="${esc(t('overview.stationList'))}">${icon('chevron', 16)}</button><h2>${esc(t('overview.stationList'))}</h2><span class="hint">${int(Object.keys(cs.owned).length)}</span></div>
    <div class="station-scroll">
      ${rows ? `<table class="data compact"><thead><tr><th>${esc(t('stations.name'))}</th><th class="right">${esc(t('stations.demand'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : `<div class="empty"><strong>${esc(t('overview.noStations'))}</strong></div>`}
    </div>`;
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
