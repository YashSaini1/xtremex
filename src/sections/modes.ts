// §5.3 Two ways to drill: pinned horizontal track (desktop), native swipe carousel (mobile).
import { gsap, ScrollTrigger, Observer, reduced, isMobile, lowEnd, webglOK } from '../lib/env';
import { lenis } from '../lib/smooth';
import { countUp } from '../lib/ui';

export function initModes() {
  const sec = document.getElementById('modes')!;
  const track = document.getElementById('modesTrack')!;
  const panels = [...track.querySelectorAll<HTMLElement>('.panel')];
  const idx = [...sec.querySelectorAll<HTMLElement>('.modes__index li')];
  const ul = sec.querySelector<HTMLElement>('.modes__ul')!;
  const setIdx = (i: number) => {
    idx.forEach((li, k) => li.classList.toggle('is-on', k === i));
    const li = idx[i];
    ul.style.width = `${li.offsetWidth}px`;
    ul.style.transform = `translateX(${li.offsetLeft}px)`;
  };
  setIdx(0);

  // core sample 3D (lazy)
  const coreCanvas = document.getElementById('core3d') as HTMLCanvasElement;
  let coreProgress = 0;
  const can3d = webglOK() && !reduced && !lowEnd;
  if (!can3d) document.documentElement.classList.add('no-webgl');
  else {
    ScrollTrigger.create({
      trigger: sec, start: 'top 200%', once: true,
      onEnter: () => import('../lib/three/core').then((m) => m.initCore(coreCanvas, () => coreProgress)),
    });
  }

  const tick = (p: HTMLElement) => p.querySelectorAll<HTMLElement>('[data-tick]').forEach((dd) => {
    const small = dd.querySelector('small')?.outerHTML ?? '';
    const o = { v: 0 };
    gsap.to(o, { v: +dd.dataset.tick!, duration: 1, ease: 'power2.out', onUpdate: () => {
      const dec = +(dd.dataset.dec || 0);
      let s = o.v.toFixed(dec);
      if (dd.dataset.sep) s = (+s).toLocaleString('en-US');
      dd.innerHTML = (dd.dataset.prefix || '') + s + small;
    } });
  });

  if (isMobile()) {
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / (panels[0].offsetWidth || 1));
      setIdx(Math.min(panels.length - 1, i));
      coreProgress = track.scrollLeft / (track.scrollWidth - track.clientWidth || 1);
    }, { passive: true });
    panels.forEach((p) => ScrollTrigger.create({ trigger: p, start: 'top 80%', once: true, onEnter: () => tick(p) }));
    return;
  }

  const dist = () => track.scrollWidth - innerWidth;
  const st = { self: null as ScrollTrigger | null };
  const horiz = gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: {
      trigger: sec, pin: sec.querySelector('.modes__pin'), start: 'top top', end: () => `+=${dist()}`, scrub: reduced ? true : 0.6, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: (self) => {
        st.self = self;
        coreProgress = self.progress;
        setIdx(Math.min(panels.length - 1, Math.round(self.progress * (panels.length - 1))));
      },
    },
  });
  panels.forEach((p) => {
    const media = p.querySelector('.panel__media > *');
    if (media && !reduced) gsap.fromTo(media, { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: horiz, start: 'left right', end: 'right left', scrub: true } });
    ScrollTrigger.create({ trigger: p, containerAnimation: horiz, start: 'left 55%', once: true, onEnter: () => tick(p) });
  });
  // index click → scroll to panel
  idx.forEach((li, i) => {
    li.style.cursor = 'pointer';
    li.addEventListener('click', () => {
      const s = st.self ?? horiz.scrollTrigger!;
      const y = s.start + (s.end - s.start) * (i / (panels.length - 1));
      lenis ? lenis.scrollTo(y, { duration: 1.2 }) : scrollTo({ top: y });
    });
  });
  // drag to scroll
  const pin = sec.querySelector<HTMLElement>('.modes__track')!;
  pin.dataset.cursor = 'Drag';
  Observer.create({
    target: pin, type: 'pointer', dragMinimum: 4,
    onDrag: (self) => {
      const y = scrollY - self.deltaX * 1.4;
      lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo({ top: y });
    },
  });
  void countUp;
}
