// Global micro-interactions: cursor, magnetic buttons, heading reveals, counters, header, videos.
import { gsap, ScrollTrigger, SplitText, reduced, finePointer } from './env';

/* ---------- custom cursor ---------- */
export function initCursor() {
  if (!finePointer || reduced) return;
  document.documentElement.classList.add('has-cursor');
  const root = document.querySelector<HTMLElement>('.cursor')!;
  const dot = root.querySelector<HTMLElement>('.cursor__dot')!;
  const ring = root.querySelector<HTMLElement>('.cursor__ring')!;
  const label = ring.querySelector('span')!;
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  gsap.ticker.add(() => {
    rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
    dot.style.transform = `translate(${mx}px,${my}px)`;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
  });
  document.addEventListener('pointerover', (e) => {
    const t = e.target as HTMLElement;
    const lab = t.closest<HTMLElement>('[data-cursor]');
    root.classList.remove('is-link', 'is-label');
    if (lab) { label.textContent = lab.dataset.cursor!; root.classList.add('is-label'); }
    else if (t.closest('a,button,video,img')) root.classList.add('is-link');
  });
}

/* ---------- magnetic ---------- */
export function initMagnetic() {
  if (!finePointer || reduced) return;
  document.querySelectorAll<HTMLElement>('.magnetic').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'xtx' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'xtx' });
    const host = el.closest<HTMLElement>('.card') ?? el;
    host.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const k = Math.min(1, 12 / Math.max(12, Math.hypot(dx, dy) * 0.35));
      xTo(gsap.utils.clamp(-12, 12, dx * 0.35 * k)); yTo(gsap.utils.clamp(-12, 12, dy * 0.35 * k));
    });
    host.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ---------- H2 masked line reveal + stretch micro-motion ---------- */
export function initHeadings() {
  document.querySelectorAll<HTMLElement>('.split-h').forEach((h) => {
    if (reduced) { gsap.from(h, { opacity: 0, duration: 0.6, scrollTrigger: { trigger: h, start: 'top 85%' } }); return; }
    const split = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'line' });
    const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 85%', once: true } });
    tl.from(split.lines, { yPercent: 110, duration: 0.9, stagger: 0.08, ease: 'xtx' })
      .fromTo(h, { '--stretch': '100%' }, { '--stretch': '125%', duration: 1.1, ease: 'xtx' }, 0);
  });
}

/* ---------- counters ---------- */
export function fmt(v: number, el: HTMLElement) {
  const dec = +(el.dataset.dec || 0);
  let s = v.toFixed(dec);
  if (el.dataset.sep) s = (+s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return (el.dataset.prefix || '') + s + (el.dataset.suffix || '');
}
export function countUp(el: HTMLElement, to: number, dur = 1.4) {
  const o = { v: 0 };
  return gsap.to(o, { v: to, duration: reduced ? 0 : dur, ease: 'power2.out', onUpdate: () => (el.textContent = fmt(o.v, el)) });
}
export function initCounters(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const to = +el.dataset.count!;
    const to2 = el.dataset.to2;
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => {
        const t = countUp(el, to);
        if (to2) t.eventCallback('onComplete', () => (el.innerHTML = `${fmt(to, el)}<span style="opacity:.5">–</span>${fmt(+to2, el)}`));
      },
    });
  });
}

/* ---------- header: solid after hero, hide on scroll down, section index ---------- */
export function initHeader() {
  const hdr = document.getElementById('hdr')!;
  const num = document.getElementById('secNum')!;
  const name = document.getElementById('secName')!;
  let last = scrollY;
  // measure the hero's end only on refresh, never inside the scroll handler (avoids forced layout)
  let heroEnd = 0;
  const measure = () => { const s = document.getElementById('hero')!.parentElement!; heroEnd = s.offsetTop + s.offsetHeight - 80; };
  ScrollTrigger.addEventListener('refresh', measure);
  measure();
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: () => {
      const y = scrollY;
      const pastHero = y > heroEnd;
      hdr.classList.toggle('is-solid', pastHero);
      hdr.classList.toggle('is-hidden', pastHero && y > last + 2);
      if (y < last - 2) hdr.classList.remove('is-hidden');
      last = y;
    },
  });
  const secs = [...document.querySelectorAll<HTMLElement>('[data-sec]')];
  secs.forEach((s, i) => {
    ScrollTrigger.create({
      trigger: s, start: 'top center', end: 'bottom center',
      onToggle: (self) => {
        if (!self.isActive) return;
        num.textContent = String(i).padStart(2, '0');
        if (name.textContent === s.dataset.sec) return;
        const dir = self.direction;
        gsap.timeline()
          .to(name, { yPercent: dir > 0 ? -110 : 110, duration: 0.2, ease: 'power2.in' })
          .add(() => { name.textContent = s.dataset.sec!; })
          .fromTo(name, { yPercent: dir > 0 ? 110 : -110 }, { yPercent: 0, duration: 0.35, ease: 'xtx' });
      },
    });
  });
}

/* ---------- video loops: play only when visible ---------- */
export function initVideos() {
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting && !reduced) { v.preload = 'auto'; v.play().catch(() => {}); }
      else v.pause();
    });
  }, { rootMargin: '100px' });
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((v) => io.observe(v));
}
