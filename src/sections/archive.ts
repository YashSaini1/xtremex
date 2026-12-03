// §5.7 Field archive: contact-sheet masonry, Flip filters, Flip lightbox with keys + swipe.
import { gsap, Flip, ScrollTrigger, Observer, reduced } from '../lib/env';

type Shot = [file: string, cat: string, size: 't' | 'w' | 's' | 'b', caption: string];
const SHOTS: Shot[] = [
  ['p18', 'pad', 'b', 'XMR-001 at sunset, Arizona pad'],
  ['p12', 'rig', 't', 'Rig at dusk, coil reel and gooseneck'],
  ['p16', 'night', 'w', 'Night operations from above'],
  ['p06', 'crew', 's', 'Cabin console'],
  ['p08', 'rig', 't', 'Injector head on the mast'],
  ['p25', 'pad', 'w', 'Pad layout, aerial'],
  ['p10', 'night', 't', 'Mast under work lights'],
  ['f-team', 'crew', 'w', 'Field crew on pad'],
  ['p02', 'rig', 's', 'Mast and top drive'],
  ['p19', 'pad', 't', 'Sunrise on the pad'],
  ['p22', 'crew', 's', 'Crew on the deck'],
  ['p23', 'rig', 's', 'Injector detail'],
  ['f-night', 'night', 'w', 'Floodlit pad at night'],
  ['p26', 'pad', 's', 'Pad from above'],
  ['p03', 'rig', 's', 'Mast against the sky'],
  ['p14', 'rig', 'w', 'Rig in the build shop'],
];

export function initArchive() {
  const grid = document.getElementById('masonry')!;
  grid.innerHTML = SHOTS.map(([f, c, s, cap], i) => `
    <figure class="shot shot--${s}" data-cat="${c}" data-i="${i}" style="margin:0">
      <button type="button" aria-label="Open photo A.${String(i + 1).padStart(2, '0')}: ${cap}" data-cursor="View">
        <picture><source srcset="/media/img/photo-${f}@640.avif 640w, /media/img/photo-${f}@1280.avif 1280w" sizes="(max-width:767px) 50vw, 33vw" type="image/avif" />
        <img src="/media/img/photo-${f}@640.webp" srcset="/media/img/photo-${f}@640.webp 640w, /media/img/photo-${f}@1280.webp 1280w" sizes="(max-width:767px) 50vw, 33vw" alt="${cap}" loading="lazy" decoding="async" /></picture>
        <span class="shot__no">A.${String(i + 1).padStart(2, '0')}</span>
        <span class="shot__meta"><span>${cap}</span><span>${c.toUpperCase()}</span></span>
      </button>
    </figure>`).join('');
  const shots = [...grid.querySelectorAll<HTMLElement>('.shot')];

  // clip reveal
  if (!reduced) ScrollTrigger.batch(shots, {
    start: 'top 92%', once: true,
    onEnter: (b) => gsap.fromTo(b, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.9, stagger: 0.08, ease: 'xtx' }),
  });

  // filters with Flip
  const chips = [...document.querySelectorAll<HTMLButtonElement>('.chipf')];
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((x) => { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    const f = c.dataset.f!;
    const state = Flip.getState(shots);
    shots.forEach((s) => s.classList.toggle('is-hidden', f !== 'all' && s.dataset.cat !== f));
    Flip.from(state, { duration: reduced ? 0 : 0.7, ease: 'expo.inOut', absolute: true, scale: true, onEnter: (el) => gsap.fromTo(el, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5 }), onLeave: (el) => gsap.to(el, { opacity: 0, scale: 0.9, duration: 0.4 }) });
    ScrollTrigger.refresh();
  }));

  // lightbox
  const lb = document.getElementById('lightbox')!;
  const img = document.getElementById('lbImg') as HTMLImageElement;
  const cap = document.getElementById('lbCap')!;
  let idx = 0, opener: HTMLElement | null = null;
  const visible = () => shots.filter((s) => !s.classList.contains('is-hidden'));
  const show = (i: number) => {
    const v = visible(); idx = (i + v.length) % v.length;
    const s = v[idx]; const n = +s.dataset.i!; const [f, c, , t] = SHOTS[n];
    img.src = `/media/img/photo-${f}@1920.webp`; img.alt = t;
    cap.textContent = `A.${String(n + 1).padStart(2, '0')} · ${c.toUpperCase()} · ${t}`;
  };
  const open = (s: HTMLElement) => {
    opener = s.querySelector('button');
    show(visible().indexOf(s));
    const thumb = s.querySelector('img')!;
    lb.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    if (!reduced) { const st = Flip.getState(thumb); Flip.from(st, { targets: img, duration: 0.6, ease: 'expo.inOut' }); void st; gsap.from(lb, { backgroundColor: 'rgba(7,8,10,0)', duration: 0.4 }); }
    (document.getElementById('lbClose') as HTMLElement).focus();
  };
  const close = () => { lb.hidden = true; document.documentElement.style.overflow = ''; opener?.focus(); };
  shots.forEach((s) => s.querySelector('button')!.addEventListener('click', () => open(s)));
  document.getElementById('lbClose')!.addEventListener('click', close);
  document.getElementById('lbPrev')!.addEventListener('click', () => show(idx - 1));
  document.getElementById('lbNext')!.addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(idx + 1);
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'Tab') { // trap focus
      const f = [...lb.querySelectorAll<HTMLElement>('button')]; const i = f.indexOf(document.activeElement as HTMLElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  Observer.create({ target: lb, type: 'touch,pointer', dragMinimum: 30, onLeft: () => show(idx + 1), onRight: () => show(idx - 1) });
}
