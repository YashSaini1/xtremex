// §5.9 cards reveal + §5.10 wordmark: slides up from a mask, font-stretch 62 → 125 %, exactly centred.
import { gsap, reduced } from '../lib/env';

export function initPartner() {
  gsap.from('.card', { y: 60, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'xtx', scrollTrigger: { trigger: '.cards', start: 'top 85%', once: true } });
}

export function initFooter() {
  const wm = document.getElementById('wordmark')!;
  // fit the wordmark to 96 % of the viewport at its final stretch
  const fit = () => {
    wm.style.setProperty('--stretch', '125%');
    wm.style.fontSize = '100px';
    const w = wm.getBoundingClientRect().width;
    wm.style.fontSize = `${(100 * innerWidth * 0.96) / w}px`;
  };
  document.fonts.ready.then(fit); addEventListener('resize', fit); fit();
  if (reduced) return;
  gsap.timeline({ scrollTrigger: { trigger: '.ftr__mark', start: 'top 95%', end: 'bottom bottom', scrub: 1 } })
    .from(wm, { yPercent: 100, ease: 'none' }, 0)
    .fromTo(wm, { '--stretch': '62%' }, { '--stretch': '125%', ease: 'none' }, 0);
}
