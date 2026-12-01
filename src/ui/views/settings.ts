import { getLang, t } from '../../i18n/i18n';
import { esc, money, int, num, empty } from '../dom';
import { icon } from '../icons';
import type { Store } from '../../app/store';
import { fmtDate } from '../../core/format';
import { tutorialActive } from '../tutorial';

export function renderSettings(s: Store): string {
  const { state, ui, index } = s;
  const lang = getLang();
  const lastSave = ui.lastSaved ? fmtDate(ui.lastSaved, lang) : t('settings.never');
  const totals = { cities: index.cities.length, stations: index.cities.reduce((n, c) => n + c.stations, 0) };

  return `
    <div class="page-head"><div><h1>${esc(t('settings.title'))}</h1><p>${esc(t('settings.subtitle'))}</p></div></div>
    <div class="grid two">
      <section class="panel">
        <div class="panel-head"><h2>${esc(t('settings.language'))}</h2></div>
        <div class="panel-body">
          <div class="row">
            <button class="btn ${lang === 'ru' ? '' : 'secondary'}" data-action="set-lang" data-lang="ru">${esc(t('settings.russian'))}</button>
            <button class="btn ${lang === 'en' ? '' : 'secondary'}" data-action="set-lang" data-lang="en">${esc(t('settings.english'))}</button>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>${esc(t('settings.tutorial'))}</h2><span class="chip ${tutorialActive(s) ? 'accent' : ''}">${esc(t(tutorialActive(s) ? 'tut.active' : 'tut.done'))}</span></div>
        <div class="panel-body">
          <p class="small muted">${esc(t('settings.tutorialHint'))}</p>
          <button class="btn secondary mt12" data-action="tutorial-restart">${icon('target', 16)} ${esc(t('settings.tutorialRestart'))}</button>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>${esc(t('settings.saving'))}</h2><span class="hint">${esc(t('settings.lastSave'))}: ${esc(lastSave)}</span></div>
        <div class="panel-body">
          <div class="row" style="justify-content:space-between;padding:6px 0">
            <span>${esc(t('settings.autosave'))}</span>
            <button class="btn sm ${state.settings.autosave ? '' : 'secondary'}" data-action="toggle-autosave">${esc(t(state.settings.autosave ? 'common.on' : 'common.off'))}</button>
          </div>
          <div class="row wrap mt12">
            <button class="btn" data-action="save-now">${icon('save', 16)} ${esc(t('settings.manualSave'))}</button>
            <button class="btn secondary" data-action="export-save">${icon('download', 16)} ${esc(t('settings.export'))}</button>
            <button class="btn secondary" data-action="import-save">${icon('upload', 16)} ${esc(t('settings.import'))}</button>
          </div>
          <p class="small muted mt12">${esc(t('settings.offlineCap'))}</p>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>${esc(t('settings.install'))}</h2></div>
        <div class="panel-body">
          <p class="small">${esc(t('settings.installHint'))}</p>
          <div class="row wrap mt12"><span class="chip">${icon('screen', 13)} PWA</span><span class="chip">${icon('refresh', 13)} Offline cache</span></div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>${esc(t('settings.dataSources'))}</h2></div>
        <div class="panel-body">
          <p class="small">${esc(t('settings.dataNote'))}</p>
          <dl class="kv mt12">
            <dt>${esc(t('common.cities'))}</dt><dd>${int(totals.cities)}</dd>
            <dt>${esc(t('common.stations'))}</dt><dd>${int(totals.stations)}</dd>
            <dt>${esc(t('common.version'))}</dt><dd>v${state.version}.0.0</dd>
            <dt>Wikidata</dt><dd><a href="https://www.wikidata.org/" target="_blank" rel="noopener">CC0 1.0</a></dd>
            <dt>OpenStreetMap</dt><dd><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">ODbL</a></dd>
          </dl>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head"><h2>${esc(t('settings.about'))}</h2></div>
        <div class="panel-body"><p class="small">${esc(t('settings.aboutText'))}</p></div>
      </section>

      <section class="panel" style="border-color:var(--danger)">
        <div class="panel-head"><h2>${esc(t('settings.reset'))}</h2></div>
        <div class="panel-body">
          <button class="btn danger" data-action="reset-game">${icon('trash', 16)} ${esc(t('settings.reset'))}</button>
        </div>
      </section>
    </div>`;
}
