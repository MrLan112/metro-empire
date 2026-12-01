import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, pct, stationName, progress, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityData, CityState } from '../../core/types';
import type { CityMetrics } from '../../game/economy';
import { pluralCount } from '../../core/format';
import { TRAINS } from '../../game/trains';

const COLORS = ['#C2542C', '#0E6B5B', '#2F5D8A', '#8A6A2F', '#6A4C93', '#A23B5A', '#4C7A3F', '#3F6E75', '#B03A3A', '#17191C'];

export function renderLines(s: Store, metrics: CityMetrics): string {
  const { state, ui } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const lang = getLang();
  const draft = ui.lineDraft;
  const owned = city.stations.filter(st => cs.owned[st.id]);

  const list = cs.lines.length ? cs.lines.map(line => {
    const lm = metrics.lineMetrics.find(l => l.id === line.id);
    const names = line.stationIds.map(id => city.stations.find(x => x.id === id)).filter(Boolean).map(st => stationName(st!));
    const route = names.length > 3 ? `${names[0]} — ${names[names.length - 1]}` : names.join(' · ');
    const freeTrains = cs.trains.filter(tr => !tr.lineId);
    return `<div class="panel">
      <div class="panel-head">
        <span class="line-badge" style="background:${esc(line.color)};height:22px"></span>
        <h2>${esc(line.name)}</h2>
        <span class="chip ${line.active ? 'ok' : ''}">${esc(t(line.active ? 'lines.active' : 'lines.inactive'))}</span>
        <span class="grow"></span>
        <button class="btn sm ghost" data-action="toggle-line" data-id="${esc(line.id)}">${icon(line.active ? 'pause' : 'play', 15)} ${esc(t(line.active ? 'lines.stop' : 'lines.start'))}</button>
        <button class="icon-btn" data-action="delete-line" data-id="${esc(line.id)}" aria-label="${esc(t('common.delete'))}">${icon('trash', 16)}</button>
      </div>
      <div class="panel-body">
        <div class="small muted mb8">${esc(route)}</div>
        <div class="grid two" style="gap:16px">
          <div>
            <dl class="kv">
              <dt>${esc(t('lines.stationsCount'))}</dt><dd>${int(line.stationIds.length)}</dd>
              <dt>${esc(t('lines.trainsAssigned'))}</dt><dd>${int(line.trainIds.length)}</dd>
              <dt>${esc(t('lines.ridership'))}</dt><dd>${int(lm?.served || 0)}</dd>
              <dt>${esc(t('lines.capacity'))}</dt><dd>${int(lm?.capacity || 0)}</dd>
              <dt>${esc(t('common.income'))}</dt><dd>${money(lm?.revenue || 0)}/${esc(t('common.hour'))}</dd>
            </dl>
            <div class="mt12">${progress(lm && lm.demand ? (lm.served / lm.demand) * 100 : 0, lm && lm.demand && lm.served / lm.demand < 0.7 ? 'warn' : '')}</div>
            ${line.trainIds.length === 0 && line.active ? `<div class="row wrap mt8" style="align-items:center;gap:10px"><p class="small text-warn" style="margin:0">${esc(t('lines.needTrain'))}</p><a class="btn sm" href="#/trains" data-action="go" data-route="trains">${icon('train', 15)} ${esc(t('overview.buyTrain'))}</a></div>` : ''}
          </div>
          <div>
            <label class="small muted" style="display:block;margin-bottom:6px">${esc(t('lines.fare'))}</label>
            <div class="fare-row">
              <input type="range" min="0.5" max="2" step="0.1" value="${cs.fare}" data-fare-input>
              <span class="fare-val" data-fare-value>${cs.fare.toFixed(1)}</span>
            </div>
            <p class="small muted mt8">${esc(t('lines.fareHint'))}</p>
            <div class="row wrap mt12">
              ${line.trainIds.length ? line.trainIds.map(id => {
                const tr = cs.trains.find(x => x.id === id);
                const model = tr ? TRAINS.find(m => m.id === tr.modelId) : null;
                return `<span class="chip">${esc(model ? (lang === 'ru' ? model.name.ru : model.name.en) : '—')} <button class="btn ghost sm" style="min-height:0;padding:0 4px" data-action="assign-train" data-train="${esc(id)}" data-line="">${icon('close', 12)}</button></span>`;
              }).join('') : `<span class="small muted">${esc(t('lines.noTrainsAvailable'))}</span>`}
            </div>
            ${freeTrains.length ? `<div class="row wrap mt8">${freeTrains.slice(0, 6).map(tr => {
              const model = TRAINS.find(m => m.id === tr.modelId);
              return `<button class="btn sm secondary" data-action="assign-train" data-train="${esc(tr.id)}" data-line="${esc(line.id)}">${icon('plus', 13)} ${esc(model ? (lang === 'ru' ? model.name.ru : model.name.en) : '—')}</button>`;
            }).join('')}</div>` : `<a class="btn sm secondary mt8" href="#/trains" data-action="go" data-route="trains">${icon('train', 15)} ${esc(t('overview.buyTrain'))}</a>`}
          </div>
        </div>
      </div>
    </div>`;
  }).join('') : `<div class="panel"><div class="panel-body">${empty(t('lines.noLines'), '', `<a class="btn" href="#/stations" data-action="go" data-route="stations">${esc(t('overview.buyStation'))}</a>`)}</div></div>`;

  const draftPanel = `<section class="panel">
    <div class="panel-head"><h2>${esc(t('lines.create'))}</h2></div>
    <div class="panel-body">
      <p class="small muted mb12">${esc(t('lines.pathHint'))}</p>
      <div class="grid two" style="gap:14px">
        <div class="stack">
          <div class="field"><label>${esc(t('lines.name'))}</label><input class="input" id="line-name" maxlength="40" placeholder="${esc(lang === 'ru' ? `Линия ${cs.lines.length + 1}` : `Line ${cs.lines.length + 1}`)}"></div>
          <div class="field"><label>${esc(t('lines.color'))}</label>
            <div class="swatches">${COLORS.map((c, i) => `<button class="swatch-btn ${i === 0 ? 'active' : ''}" style="background:${c}" data-line-color="${c}" data-action="line-color" aria-label="${c}"></button>`).join('')}</div>
          </div>
          <button class="btn" data-action="create-line">${icon('plus', 17)} ${esc(t('lines.create'))}</button>
        </div>
        <div class="field"><label data-draft-count>${esc(t('lines.selectStations'))} · ${int(draft?.stations.length || 0)}</label>
          <div class="check-list">${owned.length ? owned.map(st => {
            const checked = draft?.stations.includes(st.id);
            return `<label class="check-row"><input type="checkbox" ${checked ? 'checked' : ''} data-action="line-draft" data-id="${esc(st.id)}"><span>${esc(stationName(st))}</span><span class="meta">${int(st.demand)}</span></label>`;
          }).join('') : `<p class="small muted" style="padding:8px">${esc(t('overview.noStations'))}</p>`}</div>
        </div>
      </div>
    </div>
  </section>`;

  return `
    <div class="page-head"><div><h1>${esc(t('lines.title'))}</h1><p>${esc(t('lines.subtitle'))}</p></div>
      <div class="page-actions"><span class="chip">${esc(pluralCount(cs.lines.length, getLang(), ['линия', 'линии', 'линий'], ['line', 'lines']))}</span></div></div>
    <div class="grid side">
      <div class="stack">${list}</div>
      <div class="stack">${draftPanel}</div>
    </div>`;
}
