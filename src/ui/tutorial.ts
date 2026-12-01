import { t } from '../i18n/i18n';
import { esc } from './dom';
import { icon } from './icons';
import type { Store } from '../app/store';

interface TutorialAction {
  route: string;
  icon: string;
  labelKey: string;
}

interface TutorialStepDef {
  icon: string;
  titleKey: string;
  textKey: string;
  actions: TutorialAction[];
}

/**
 * Five short tasks that walk a new player from the first station to the first
 * station upgrade. Steps advance from real game actions in game/actions.ts, so
 * the widget never shows a task that has already been completed.
 */
const STEPS: TutorialStepDef[] = [
  {
    icon: 'pin',
    titleKey: 'tut.t1',
    textKey: 'tut.d1',
    actions: [{ route: 'stations', icon: 'pin', labelKey: 'tut.openStations' }],
  },
  {
    icon: 'route',
    titleKey: 'tut.t2',
    textKey: 'tut.d2',
    actions: [{ route: 'lines', icon: 'route', labelKey: 'tut.openLines' }],
  },
  {
    icon: 'train',
    titleKey: 'tut.t3',
    textKey: 'tut.d3',
    actions: [{ route: 'trains', icon: 'train', labelKey: 'tut.openTrains' }],
  },
  {
    icon: 'track',
    titleKey: 'tut.t4',
    textKey: 'tut.d4',
    actions: [{ route: 'lines', icon: 'route', labelKey: 'tut.openLines' }],
  },
  {
    icon: 'sparkle',
    titleKey: 'tut.t5',
    textKey: 'tut.d5',
    actions: [
      { route: 'stations', icon: 'pin', labelKey: 'tut.openStations' },
      { route: 'research', icon: 'flask', labelKey: 'tut.openResearch' },
    ],
  },
];

export const TUTORIAL_TOTAL = STEPS.length;

export function tutorialStep(s: Store): number {
  const raw = Number(s.state.tutorialStep);
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return raw;
}

export function tutorialActive(s: Store): boolean {
  const step = tutorialStep(s);
  return step < TUTORIAL_TOTAL && step !== 99;
}

export function renderTutorial(s: Store): string {
  if (!s.state.currentCity) return '';
  const step = tutorialStep(s);
  if (step >= TUTORIAL_TOTAL || step === 99) return '';

  const idx = Math.min(TUTORIAL_TOTAL - 1, step);
  const def = STEPS[idx];
  const collapsed = s.state.settings.tutorialCollapsed === true;
  const progress = Math.round(((idx + 1) / TUTORIAL_TOTAL) * 100);

  if (collapsed) {
    return `<button class="tut-fab" data-action="tutorial-expand" data-tut-step="${idx + 1}" aria-label="${esc(t('tut.open'))}" title="${esc(t('tut.open'))}">
      ${icon('target', 22)}
      <span class="tut-badge">${idx + 1}</span>
    </button>`;
  }

  return `<aside class="tut-card" role="complementary" aria-label="${esc(t('tut.title'))}" data-tut-step="${idx + 1}">
    <div class="tut-head">
      <span class="tut-icon">${icon(def.icon, 18)}</span>
      <div class="tut-heading"><b>${esc(t('tut.title'))}</b><small>${esc(t('tut.step', { n: idx + 1, total: TUTORIAL_TOTAL }))}</small></div>
      <button class="icon-btn tut-collapse" data-action="tutorial-collapse" aria-label="${esc(t('tut.collapse'))}" title="${esc(t('tut.collapse'))}">${icon('minus', 16)}</button>
    </div>
    <h3 class="tut-task">${esc(t(def.titleKey))}</h3>
    <p class="tut-desc">${esc(t(def.textKey))}</p>
    <div class="tut-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>
    <div class="tut-actions">
      ${def.actions.map(a => `<button class="btn sm" data-action="go" data-route="${a.route}">${icon(a.icon, 15)} ${esc(t(a.labelKey))}</button>`).join('')}
      <button class="btn sm ghost" data-action="tutorial-next">${esc(t('tut.next'))}</button>
    </div>
    <button class="tut-skip" data-action="tutorial-skip">${esc(t('tut.skip'))}</button>
  </aside>`;
}
