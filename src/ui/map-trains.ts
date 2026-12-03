import type { CityState, PlayerLine } from '../core/types';
import type { Pt } from '../maps/layout';
import { lineTransit, phaseAt, TRANSIT_ARRIVAL_MS } from '../game/transit';

/**
 * Train markers are pure SVG/SMIL. The animation clock and the payout clock
 * share `lineTransit`, so the train reaches a station exactly when the tick
 * credits the fare for that arrival. Re-rendering the map does not restart the
 * movement: the negative `begin` value is derived from the document timeline
 * and the current transit phase.
 */
export function renderMapTrains(cs: CityState, pos: Map<string, Pt>): string {
  const now = Date.now();
  const docNow = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
  const rings: string[] = [];
  const trains: string[] = [];

  for (const line of cs.lines) {
    if (!line.active || line.stationIds.length < 2 || line.trainIds.length < 1) continue;
    const points = line.stationIds.map(id => pos.get(id));
    if (points.some(p => !p)) continue;
    const pts = points as Pt[];
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const color = safeColor(line.color);
    const transits = lineTransit(line, line.stationIds.length, line.trainIds.length, cs);

    for (let i = 0; i < transits.length; i++) {
      const transit = transits[i];
      const phase = phaseAt(transit, now);
      const cycleSec = transit.cycleMs / 1000;
      const phaseSec = phase / 1000;
      const begin = ((((docNow - phaseSec) % cycleSec) + cycleSec) % cycleSec) - cycleSec;

      const arrival = arrivalStation(line, phase);
      if (arrival) {
        const p = pts[arrival.index];
        if (p) {
          rings.push(`<circle class="arrival-ring" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="7" fill="none" stroke="${color}" stroke-width="2">
            <animate attributeName="r" from="6" to="17" dur="0.9s" fill="freeze"/>
            <animate attributeName="opacity" from="0.95" to="0" dur="0.9s" fill="freeze"/>
          </circle>`);
        }
      }

      trains.push(`<g class="map-train" data-line="${escapeAttr(line.id)}">
        <circle cx="0" cy="0" r="8" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.4">
          <animate attributeName="r" values="8;15;8" dur="2.6s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.45;0;0.45" dur="2.6s" repeatCount="indefinite"/>
        </circle>
        <rect x="-8.5" y="-4.5" width="17" height="9" rx="2.5" fill="#10161d" opacity="0.18" transform="translate(0.7 1.1)"/>
        <rect x="-8.5" y="-4.5" width="17" height="9" rx="2.5" fill="${color}" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="-5.6" y="-2.2" width="4.2" height="4.4" rx="1" fill="#ffffff" opacity="0.9"/>
        <rect x="0.2" y="-2.2" width="4.2" height="4.4" rx="1" fill="#ffffff" opacity="0.9"/>
        <animateMotion dur="${cycleSec.toFixed(3)}s" begin="${begin.toFixed(3)}s" repeatCount="indefinite" rotate="auto" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" path="${escapeAttr(d)}"/>
      </g>`);
    }
  }

  return rings.join('') + trains.join('');
}

/**
 * If a train has just reached a station, return that station index. The window
 * is slightly shorter than the ticker period, so each arrival is flashed once.
 */
function arrivalStation(line: PlayerLine, phaseMs: number): { index: number } | null {
  const n = line.stationIds.length;
  if (n < 2) return null;
  const since = phaseMs % TRANSIT_ARRIVAL_MS;
  if (since > 850) return null;
  const arrival = Math.floor(phaseMs / TRANSIT_ARRIVAL_MS);
  const cycle = 2 * (n - 1);
  const idx = ((arrival % cycle) + cycle) % cycle;
  const station = idx <= n - 1 ? idx : cycle - idx;
  return { index: station };
}

function safeColor(value: string): string {
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : '#0b5d7a';
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
