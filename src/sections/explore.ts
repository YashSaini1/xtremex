// §5.4 Explore the machine: pinned ~250 vh, lazy Three.js, part list + hotspots + fact card.
import { gsap, ScrollTrigger, reduced, lowEnd, webglOK } from '../lib/env';
import type { ExploreAPI } from '../lib/three/explore';

// Facts only from CLAUDE.md §8 / §4.
const FACTS: Record<string, [string, string]> = {
  mast: ['Mast', '15 m mast. Built for a target depth of 500–2,000 m.'],
  topdrive: ['Top drive', 'AC-electric top drive for the rotary section. Hybrid AC-electric platform.'],
  injector: ['Injector head', 'Drives the coiled tube. Coil-only pre-collar ran at ~520 ft/day, 2.6× conventional.'],
  gooseneck: ['Gooseneck', 'Carries the tube from reel to injector. Coil and rotary in a single rig.'],
  reel: ['Coil reel', 'Feeds the coiled tubing for the pre-collar. One bit re-run reached 1,359 ft.'],
  cabin: ['Cabin', 'Crew of 6 on pad, vs 18 conventional. Alerts reach rig and office by phone and email.'],
};
const ORDER = Object.keys(FACTS);

export function initExplore() {
  const sec = document.getElementById('explore')!;
  const canvas = document.getElementById('exploreGL') as HTMLCanvasElement;
  const list = [...document.querySelectorAll<HTMLButtonElement>('#partsList button')];
  const card = document.getElementById('partCard')!;
  const hotBox = document.getElementById('hotspots')!;
  let api: ExploreAPI | null = null;
  let current: string | null = null;
  const use3d = webglOK() && !reduced && !lowEnd;

  // hotspots
  const hots: Record<string, HTMLButtonElement> = {};
  const fallbackPos: Record<string, [number, number]> = { mast: [0.62, 0.2], topdrive: [0.6, 0.36], injector: [0.6, 0.55], gooseneck: [0.5, 0.42], reel: [0.42, 0.6], cabin: [0.74, 0.66] };
  ORDER.forEach((k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'hot'; b.setAttribute('aria-label', FACTS[k][0]); b.dataset.cursor = 'Explore';
    b.addEventListener('click', () => select(k));
    hotBox.appendChild(b); hots[k] = b;
    const [x, y] = fallbackPos[k]; b.style.left = `${x * 100}%`; b.style.top = `${y * 100}%`;
  });

  function select(k: string | null) {
    current = k === current ? null : k;
    list.forEach((b) => b.classList.toggle('is-on', b.dataset.part === current));
    Object.entries(hots).forEach(([p, b]) => b.classList.toggle('is-on', p === current));
    api?.focus(current);
    if (!current) { gsap.to(card, { autoAlpha: 0, y: 10, duration: 0.2, onComplete: () => (card.hidden = true) }); return; }
    const [title, text] = FACTS[current];
    document.getElementById('pcNum')!.textContent = `0${ORDER.indexOf(current) + 1} · PART`;
    document.getElementById('pcTitle')!.textContent = title;
    document.getElementById('pcText')!.textContent = text;
    card.hidden = false;
    gsap.fromTo(card, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'xtx' });
  }
  list.forEach((b) => {
    b.addEventListener('click', () => select(b.dataset.part!));
    b.addEventListener('pointerenter', () => api?.focus(b.dataset.part!));
    b.addEventListener('pointerleave', () => api?.focus(current));
  });
  document.getElementById('pcClose')!.addEventListener('click', () => select(null));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) select(null); });

  if (!use3d) { document.documentElement.classList.add('no-webgl'); sec.classList.add('show-hot'); return; }

  canvas.dataset.cursor = 'Drag';
  let progress = 0;
  ScrollTrigger.create({
    trigger: sec, start: 'top 200%', once: true,
    onEnter: () => import('../lib/three/explore').then((m) => {
      api = m.initExplore(canvas, (p) => api?.focus(p ?? current), (p) => select(p));
      api.setScroll(progress);
      gsap.ticker.add(() => {
        if (!api) return;
        ORDER.forEach((k) => {
          const pt = api!.project(k);
          if (pt) { hots[k].style.left = `${pt.x * 100}%`; hots[k].style.top = `${pt.y * 100}%`; }
        });
      });
    }),
  });
  ScrollTrigger.create({
    trigger: sec, pin: sec.querySelector('.explore__pin'), start: 'top top', end: '+=250%', scrub: true,
    onUpdate: (self) => {
      progress = self.progress;
      api?.setScroll(progress);
      sec.classList.toggle('show-hot', progress > 0.4 && progress < 0.9 || !!current);
    },
  });
}
