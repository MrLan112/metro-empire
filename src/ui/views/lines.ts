import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, stationName, lineName, progress, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import type { CityData, CityState, LineData } from '../../core/types';
import { realLineMissingCost, realLineNextStation, type CityMetrics } from '../../game/economy';
import { pickOwnedRun, realLineProgress, realOwnedRuns } from '../../game/network';
import { pluralCount } from '../../core/format';
import { TRAINS } from '../../game/trains';

const COLORS = ['#C2410C', '#0B5D7A', '#2F5D8A', '#8A6A2F', '#6A4C93', '#A23B5A', '#4C7A3F', '#3F6E75', '#B02A37', '#10161D'];

function sameStationSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every(id => set.has(id));
}

interface RealLineRow {
  line: LineData;
  order: string[];
  ownedIds: string[];
  missingIds: string[];
  created: boolean;
  createdStations: number;
  run: string[] | null;
  nextCost: number;
  missingCost: number;
}

function realLineRows(s: Store, city: CityData, cs: CityState): RealLineRow[] {
  return city.lines.map(line => {
    const progress = realLineProgress(city, cs, line);
    const playerLine = cs.lines.find(l => l.realLineId === line.id || sameStationSet(l.stationIds, progress.order));
    const next = realLineNextStation(s.state, city, cs, line);
    return {
      line,
      order: progress.order,
      ownedIds: progress.ownedIds,
      missingIds: progress.missingIds,
      created: !!playerLine,
      createdStations: playerLine?.stationIds.length || 0,
      run: pickOwnedRun(realOwnedRuns(city, cs, line)),
      nextCost: next?.cost || 0,
      missingCost: progress.missingIds.length ? realLineMissingCost(s.state, city, cs, line) : 0,
    };
  }).sort((a, b) => {
    if (a.created !== b.created) return a.created ? 1 : -1;
    if (a.missingIds.length !== b.missingIds.length) return a.missingIds.length - b.missingIds.length;
    return lineName(a.line).localeCompare(lineName(b.line), getLang() === 'ru' ? 'ru' : 'en');
  });
}

export function renderLines(s: Store, metrics: CityMetrics): string {
  const { state, ui } = s;
  const city = s.cities.get(state.currentCity || '');
  const cs = state.currentCity ? state.cities[state.currentCity] : null;
  if (!city || !cs) return empty(t('error.noSave'), '', '');
  const lang = getLang();
  const draft = ui.lineDraft;
  const owned = city.stations.filter(st => cs.owned[st.id]);
  const rows = realLineRows(s, city, cs);
  const createdCount = rows.filter(r => r.created).length;

  const realList = rows.map(row => {
    const total = row.order.length;
    const ownedCount = row.ownedIds.length;
    const complete = total >= 2 && row.missingIds.length === 0;
    const missingNames = row.missingIds.slice(0, 6).map(id => {
      const st = city.stations.find(x => x.id === id);
      return st ? stationName(st) : id;
    });
    const moreNames = row.missingIds.length > missingNames.length ? ` +${row.missingIds.length - missingNames.length}` : '';
    let missingHint: string;
    if (!row.missingIds.length) {
      missingHint = t('lines.allOwned');
    } else if (row.run && row.run.length >= 2 && !row.created) {
      missingHint = `${t('lines.segmentHint', { owned: ownedCount, total, count: row.run.length })} · ${t('lines.missingTotal', { price: money(row.missingCost) })}`;
    } else if (row.created && row.createdStations < total) {
      missingHint = `${t('lines.segmentOpenHint', { owned: ownedCount, total })} · ${t('lines.missingTotal', { price: money(row.missingCost) })}`;
    } else {
      missingHint = `${t('lines.missingHint', { count: pluralCount(row.missingIds.length, lang, ['станцию', 'станции', 'станций'], ['station', 'stations']) })} · ${t('lines.missingTotal', { price: money(row.missingCost) })}`;
    }

    const canBuyNext = row.nextCost > 0 && state.money >= row.nextCost;
    const buyLabel = ownedCount === 0 ? t('lines.buyFirst') : t('lines.buyNext');
    const buyButton = row.nextCost
      ? `<button class="btn sm secondary" data-action="buy-real-line-stations" data-id="${esc(row.line.id)}" ${canBuyNext ? '' : 'disabled'}>${icon('plus', 15)} ${esc(buyLabel)} ${money(row.nextCost)}</button>`
      : '';
    const needHint = row.nextCost && !canBuyNext
      ? `<span class="small muted">${esc(t('lines.needMoney', { price: money(row.nextCost - state.money) }))}</span>`
      : '';

    let action = '';
    if (total < 2) {
      action = `<span class="chip">${esc(t('lines.noStationsData'))}</span>`;
    } else if (row.created) {
      const label = row.createdStations < total
        ? t('lines.segmentOpen', { count: row.createdStations })
        : t('lines.createdReal');
      action = `<span class="chip ok">${esc(label)}</span>${row.createdStations < total ? `${buyButton}${needHint}` : ''}`;
    } else if (complete) {
      action = `<button class="btn sm" data-action="create-real-line" data-id="${esc(row.line.id)}">${icon('plus', 15)} ${esc(t('lines.createReal'))}</button>`;
    } else {
      const segmentButton = row.run && row.run.length >= 2
        ? `<button class="btn sm" data-action="create-real-line" data-id="${esc(row.line.id)}">${icon('route', 15)} ${esc(t('lines.createSegment', { count: row.run.length }))}</button>`
        : '';
      action = `${segmentButton}${buyButton}${needHint}`;
    }

    return `<div class="real-line-row${row.created ? ' done' : ''}">
      <span class="line-badge" style="background:${esc(row.line.color)}"></span>
      <div class="real-line-main">
        <div class="real-line-top">
          <strong>${esc(lineName(row.line))}</strong>
          <span class="chip">${int(ownedCount)} / ${int(total)}</span>
        </div>
        ${progress(total ? (ownedCount / total) * 100 : 0, complete ? '' : 'signal')}
        <div class="small muted mt8">${esc(missingHint)}</div>
        ${missingNames.length ? `<div class="real-line-missing">${esc(missingNames.join(' · '))}${moreNames ? esc(moreNames) : ''}</div>` : ''}
      </div>
      <div class="real-line-actions">${action}</div>
    </div>`;
  }).join('');

  const realPanel = `<section class="panel">
    <div class="panel-head">
      <div><h2>${esc(t('lines.realTitle'))}</h2><p class="small muted" style="margin:2px 0 0">${esc(t('lines.realSubtitle'))}</p></div>
      <div class="row wrap" style="gap:8px">
        <span class="chip accent">${int(createdCount)} / ${int(city.lines.length)}</span>
        ${createdCount < city.lines.length ? `<button class="btn sm" data-action="collect-real-lines" title="${esc(t('lines.collectHint'))}">${icon('route', 15)} ${esc(t('lines.collectAll'))}</button>` : ''}
      </div>
    </div>
    ${rows.length
      ? `<div class="panel-body flush"><div class="real-line-list">${realList}</div></div>`
      : `<div class="panel-body">${empty(t('lines.noRealLines'), '', '')}</div>`}
  </section>`;

  const playerList = cs.lines.length ? cs.lines.map(line => {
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

  const manualPanel = `<section class="panel">
    <div class="panel-head">
      <div><h2>${esc(t('lines.manualTitle'))}</h2><p class="small muted" style="margin:2px 0 0">${esc(t('lines.manualHint'))}</p></div>
      <span class="chip">${esc(t('lines.optional'))}</span>
    </div>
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
      <div class="page-actions"><span class="chip">${esc(pluralCount(cs.lines.length, lang, ['линия', 'линии', 'линий'], ['line', 'lines']))}</span></div></div>
    <div class="stack">
      ${cs.lines.length ? `<div class="page-head" style="margin-top:4px"><div><h1 style="font-size:19px">${esc(t('lines.myLines'))}</h1><p class="muted small">${esc(t('lines.myLinesHint'))}</p></div></div>${playerList}` : ''}
      ${realPanel}
      ${manualPanel}
    </div>`;
}
