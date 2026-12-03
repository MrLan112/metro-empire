import { getStore, notify } from '../app/store';

interface ViewState { x: number; y: number; k: number }
const views = new Map<string, ViewState>();

export function initMapInteractions(): void {
  const canvas = document.getElementById('map-canvas');
  const svg = document.getElementById('map-svg') as SVGSVGElement | null;
  if (!canvas || !svg) return;
  const key = `map:${canvas.dataset.city || 'city'}`;
  const view = views.get(key) || { x: 0, y: 0, k: 1 };
  apply(svg, view);

  let dragging = false;
  let moved = false;
  let startX = 0, startY = 0;
  let originX = 0, originY = 0;
  const pointers = new Map<number, { x: number; y: number }>();
  let pinchDist = 0;

  const toSvgScale = (): number => {
    const rect = svg.getBoundingClientRect();
    return 1000 / Math.max(1, rect.width);
  };

  svg.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('.station-node')) return;
    dragging = true; moved = false;
    startX = e.clientX; startY = e.clientY;
    originX = view.x; originY = view.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svg.setPointerCapture(e.pointerId);
    svg.style.cursor = 'grabbing';
  });

  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist) {
        const factor = d / pinchDist;
        zoomAt(view, svg, (a.x + b.x) / 2, (a.y + b.y) / 2, factor);
      }
      pinchDist = d;
      moved = true;
      return;
    }
    const s = toSvgScale();
    const dx = (e.clientX - startX) * s;
    const dy = (e.clientY - startY) * s;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    view.x = originX + dx;
    view.y = originY + dy;
    apply(svg, view);
  });

  const end = (e: PointerEvent): void => {
    dragging = false;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchDist = 0;
    svg.style.cursor = '';
    views.set(key, view);
    if (moved) suppressClick = true;
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    zoomAt(view, svg, e.clientX, e.clientY, factor);
    views.set(key, view);
  }, { passive: false });

  svg.addEventListener('dblclick', (e) => {
    e.preventDefault();
    zoomAt(view, svg, e.clientX, e.clientY, 1.5);
    views.set(key, view);
  });

  // action buttons
  const toolbar = canvas.closest('.map-shell');
  toolbar?.querySelectorAll<HTMLElement>('[data-action="map-zoom"], [data-action="map-reset"]').forEach(btn => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      if (btn.dataset.action === 'map-reset') {
        view.x = 0; view.y = 0; view.k = 1;
      } else {
        const dir = parseFloat(btn.dataset.dir || '1');
        const rect = svg.getBoundingClientRect();
        const host = toolbar?.closest('.view') || document.body;
        const hostRect = host.getBoundingClientRect();
        zoomAt(view, svg, rect.left + rect.width / 2 + hostRect.left * 0, rect.top + rect.height / 2, dir > 0 ? 1.25 : 0.8);
      }
      apply(svg, view);
      views.set(key, view);
    });
  });
}

let suppressClick = false;
export function consumeSuppressClick(): boolean {
  const v = suppressClick;
  suppressClick = false;
  return v;
}

function apply(svg: SVGSVGElement, v: ViewState): void {
  const layers = svg.querySelector('#map-layers') as SVGGElement | null;
  if (!layers) return;
  layers.setAttribute('transform', `translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) scale(${v.k.toFixed(3)})`);
  const labels = svg.querySelector('#map-labels') as SVGGElement | null;
  if (labels) labels.style.display = v.k > 1.45 ? '' : 'none';
}

function zoomAt(view: ViewState, svg: SVGSVGElement, clientX: number, clientY: number, factor: number): void {
  const rect = svg.getBoundingClientRect();
  const scale = 1000 / Math.max(1, rect.width);
  const px = (clientX - rect.left) * scale;
  const py = (clientY - rect.top) * (700 / Math.max(1, rect.height));
  const k2 = Math.max(0.55, Math.min(7, view.k * factor));
  const f = k2 / view.k;
  view.x = px - (px - view.x) * f;
  view.y = py - (py - view.y) * f;
  view.k = k2;
  apply(svg, view);
}

export function resetMapView(): void {
  views.clear();
}
