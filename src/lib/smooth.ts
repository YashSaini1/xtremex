import Lenis from 'lenis';
import { gsap, ScrollTrigger, reduced } from './env';

export let lenis: Lenis | null = null;

export function initSmooth() {
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis!.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  // anchor links with header offset
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href')!;
    const el = id === '#top' ? document.body : document.querySelector<HTMLElement>(id);
    if (!el) return;
    e.preventDefault();
    const hdr = 68;
    if (lenis) lenis.scrollTo(el, { offset: id === '#top' ? 0 : -hdr, duration: 1.6 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - hdr });
    if (id !== '#top') el.setAttribute('tabindex', '-1'), el.focus({ preventScroll: true });
  });
}
