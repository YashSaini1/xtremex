// §5.2 Field results: count-ups (once), race bars grow, axes draw, hover/focus dims others.
import { gsap, reduced } from '../lib/env';

export function initResults() {
  const sec = document.getElementById('results')!;
  const bars = [...sec.querySelectorAll<HTMLElement>('.bar')];
  const max = 9.5;
  bars.forEach((b) => b.style.setProperty('--w', String(+b.dataset.days! / max)));

  const tl = gsap.timeline({ scrollTrigger: { trigger: sec.querySelector('.race'), start: 'top 75%', once: true } });
  if (!reduced) {
    tl.from(sec.querySelectorAll('.race__axis path, .race__grid path'), { drawSVG: '0%', duration: 0.8, stagger: 0.03, ease: 'xtx' })
      .from(sec.querySelectorAll('.bar__track i'), { scaleX: 0, duration: 1.1, stagger: 0.15, ease: 'expo.out' }, 0.3)
      .from(sec.querySelectorAll('.bar__track b'), { left: 0, autoAlpha: 0, duration: 1.1, stagger: 0.15, ease: 'expo.out' }, 0.3);
  }
  const wrap = sec.querySelector('.race__bars')!;
  const on = (b: HTMLElement | null) => {
    wrap.classList.toggle('is-hover', !!b);
    bars.forEach((x) => x.classList.toggle('is-active', x === b));
  };
  bars.forEach((b) => {
    b.addEventListener('pointerenter', () => on(b));
    b.addEventListener('focus', () => on(b));
    b.addEventListener('pointerleave', () => on(null));
    b.addEventListener('blur', () => on(null));
  });
}
