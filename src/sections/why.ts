// §5.1 Statement: pinned manifesto, words scrub 18 % → 100 %; stat cells rise after unpin.
import { gsap, SplitText, reduced } from '../lib/env';

export function initWhy() {
  const sec = document.getElementById('why')!;
  const man = document.getElementById('manifesto')!;
  // clip-path wipe in from the dimmed hero
  if (!reduced) gsap.fromTo(sec, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true } });

  const split = SplitText.create(man, { type: 'words', wordsClass: 'w' });
  const teal = man.querySelectorAll('em .w');
  if (reduced) { gsap.set(split.words, { opacity: 1 }); gsap.set(teal, { color: 'var(--teal)' }); }
  else {
    const tl = gsap.timeline({ scrollTrigger: { trigger: sec.querySelector('.why__pin'), start: 'top top', end: '+=150%', pin: true, scrub: true } });
    tl.to(split.words, { opacity: 1, stagger: 0.1, duration: 0.4, ease: 'none' })
      .to(teal, { color: '#16B9CC', stagger: 0.1, duration: 0.3 }, '>-0.6');
    gsap.to(sec.querySelector('.why__bg img'), { yPercent: 8, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  gsap.from(sec.querySelectorAll('.stat'), { y: 60, autoAlpha: 0, duration: 0.8, stagger: 0.06, ease: 'xtx', scrollTrigger: { trigger: sec.querySelector('.stats'), start: 'top 85%', once: true } });
}
