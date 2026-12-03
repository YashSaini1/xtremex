// §5.8 Pedigree: rail draws on scroll, years odometer, background bone → ink by the end.
import { gsap, reduced } from '../lib/env';

export function initPedigree() {
  const sec = document.getElementById('pedigree')!;
  const odo = [...sec.querySelectorAll<HTMLElement>('.odo')];
  const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 60%', end: 'bottom bottom', scrub: reduced ? false : 1 } });
  tl.from(sec.querySelector('.rail__svg path'), { drawSVG: '0%', duration: 0.6, ease: 'none' }, 0)
    .from(sec.querySelectorAll('.rail__nodes li'), { autoAlpha: 0, y: 30, stagger: 0.1, duration: 0.2 }, 0.05);
  odo.forEach((el, i) => {
    const to = +el.dataset.yr!; const o = { v: to - 40 };
    tl.to(o, { v: to, duration: 0.25, ease: 'power2.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) }, 0.08 + i * 0.14);
  });
  tl.to(sec, { backgroundColor: '#07080A', color: '#ECEAE4', duration: 0.3, ease: 'expo.inOut' }, 0.75);
  if (reduced) odo.forEach((el) => (el.textContent = el.dataset.yr!));
}
