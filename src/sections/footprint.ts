// §5.6 Pictogram infographic. Custom 24px-grid icons, 1.5px strokes, built in code.
import { gsap, reduced } from '../lib/env';
import { initCounters } from '../lib/ui';

const ICON: Record<string, string> = {
  rig: '<path d="M9 21V4h3v17M9 7h3M9 11h3M9 15h3"/><path d="M3 21h18M12 6l5 3v4"/><rect x="14" y="13" width="6" height="5"/>',
  water: '<rect x="2" y="9" width="13" height="8" rx="3"/><path d="M15 11h4l3 3v3h-7"/><circle cx="6" cy="18.5" r="1.5"/><circle cx="18" cy="18.5" r="1.5"/><path d="M8.5 11.5c0 1-1 1.6-1 2.4a1 1 0 0 0 2 0c0-.8-1-1.4-1-2.4z"/>',
  fuel: '<rect x="2" y="9" width="13" height="8" rx="1"/><path d="M15 11h4l3 3v3h-7"/><circle cx="6" cy="18.5" r="1.5"/><circle cx="18" cy="18.5" r="1.5"/><path d="M6 12h5M6 14h5"/>',
  person: '<circle cx="12" cy="6" r="3"/><path d="M6 21v-5a6 6 0 0 1 12 0v5"/><path d="M8 5.5h8"/>',
};
const ROWS: [string, string, string, number, number][] = [
  ['rig', 'Rigs', 'ON PROGRAM', 3, 1],
  ['water', 'Water trucks', 'DELIVERIES', 18, 2],
  ['fuel', 'Fuel trucks', 'DELIVERIES', 6, 1],
  ['person', 'Personnel', 'ON PAD', 18, 6],
];

export function initFootprint() {
  const box = document.getElementById('picto')!;
  const svg = (k: string, extra = '') => `<svg class="ico ${extra}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
  box.innerHTML = ROWS.map(([k, name, sub, a, b]) => `
    <div class="prow" tabindex="0" aria-label="${name}: ${a} conventional, ${b} with XMR-001">
      <div class="prow__name">${name}<small>${sub}</small></div>
      <div class="prow__sets">
        <div class="pset pset--c"><span class="pset__lab">CONVENTIONAL</span>${Array.from({ length: a }, (_, i) => svg(k, i >= b ? 'surplus' : '')).join('')}<b class="pset__count">${a}</b></div>
        <div class="pset pset--x"><span class="pset__lab">XMR-001</span>${Array.from({ length: b }, () => svg(k)).join('')}<b class="pset__count">${b}</b></div>
      </div>
      <svg class="prow__link" preserveAspectRatio="none" viewBox="0 0 100 2"><path d="M 0 1 H 100"/></svg>
    </div>`).join('');

  const rows = box.querySelectorAll('.prow');
  if (!reduced) {
    rows.forEach((r) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: r, start: 'top 80%', once: true } });
      tl.from(r.querySelectorAll('.pset--c .ico'), { autoAlpha: 0, y: 8, stagger: 0.03, duration: 0.3 })
        .to(r.querySelectorAll('.pset--c .ico.surplus'), { opacity: 0.18, scale: 0.8, stagger: 0.03, duration: 0.35, ease: 'power2.out' }, '+=0.15')
        .from(r.querySelectorAll('.pset--x .ico, .pset--x .pset__count'), { autoAlpha: 0, x: -10, stagger: 0.06, duration: 0.4, ease: 'xtx' }, '<');
    });
  } else rows.forEach((r) => r.querySelectorAll('.surplus').forEach((i) => i.classList.add('is-surplus')));
  initCounters(document.getElementById('footprint')!);
}
