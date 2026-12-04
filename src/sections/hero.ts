// §4 Hero: pinned, scroll-scrubbed image sequence + 7 chapter overlays on ONE master timeline.
import { gsap, ScrollTrigger, SplitText, reduced, saveData, isMobile } from '../lib/env';
import { FramePlayer } from '../lib/framePlayer';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;

export function initHero(): Promise<void> {
  const hero = $('#hero');
  const canvas = $<HTMLCanvasElement>('#heroCanvas');
  const gaugeFt = $('#gaugeFt'), gaugeTag = $('#gaugeTag'), gauge = $('#gauge');
  const time = $('#heroTime');
  const hint = $('#hint');
  const usePosters = reduced || saveData;
  const mobile = isMobile();
  // Portrait phones get their own 9:16 film (812x1440, cropped to follow the rig); everything
  // else gets the 16:9 one. Re-checked on rotation.
  const portraitMQ = matchMedia('(max-width: 767px) and (orientation: portrait)');
  const pad = (i: number) => String(i).padStart(4, '0');
  // Bump when a frame set is replaced under the same file names: frames are cached for 30 days
  // (public/_headers), so without a new URL phones keep showing the old frames.
  const FRAMES_V = { m: 3 }; // desktop frames are unchanged, so their URLs stay unversioned
  const frameSet = (portrait: boolean) => portrait
    ? { count: 600, url: (i: number) => `/hero/m/hero-${pad(i)}.webp?v=${FRAMES_V.m}`, max: 60 }
    : { count: 1200, url: (i: number) => `/hero/d/hero-${pad(i)}.webp`, max: 90 };

  /* ---------- loader ---------- */
  const loader = $('#loader'), lBar = $('#loaderBar'), lPct = $('#loaderPct'), lFt = $('#loaderFt');
  const setLoad = (p: number) => {
    const q = Math.min(1, p);
    lBar.style.width = `${q * 100}%`;
    lPct.textContent = `${Math.round(q * 100)}%`;
    lFt.textContent = String(Math.round(q * 0)).padStart(3, '0');
  };

  let player: FramePlayer | null = null;
  let ready: Promise<void>;
  if (usePosters) {
    document.documentElement.classList.add('is-reduced');
    const box = $('.hero__posters');
    for (let i = 1; i <= 7; i++) {
      const img = new Image();
      img.src = portraitMQ.matches ? `/hero/m/poster-m-0${i}.webp?v=${FRAMES_V.m}` : `/hero/poster-0${i}.webp`; img.alt = ''; img.decoding = 'async';
      if (i === 1) img.style.opacity = '1';
      box.appendChild(img);
    }
    ready = Promise.resolve();
    setLoad(1);
  } else {
    // WebP, not AVIF, for the scrubbed sequence: AVIF frames take ~8x longer to decode
    // (≈43 ms vs ≈5 ms each), which made fast scrolling outrun the decoder.
    const fs0 = frameSet(portraitMQ.matches);
    player = new FramePlayer(canvas, { count: fs0.count, url: fs0.url, maxBitmaps: fs0.max });
    portraitMQ.addEventListener('change', (e) => {
      const n = frameSet(e.matches);
      player!.setSource(n.count, n.url, n.max);
    });
    const FIRST = 60;
    player.onProgress = (n) => setLoad(n / FIRST);
    ready = player.start(FIRST);
    if (import.meta.env.DEV) (window as unknown as { __player: FramePlayer }).__player = player;
    gsap.ticker.add(() => player!.tick());
  }
  // never block more than ~1.5 s
  const reveal = Promise.race([ready, new Promise<void>((r) => setTimeout(r, 1500))]).then(() => {
    setLoad(1);
    loader.classList.add('is-done');
  });

  /* ---------- overlays ---------- */
  const splits = [...hero.querySelectorAll<HTMLElement>('.split')].map((el) =>
    SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'line' }));
  const [s1, s2, s7] = splits;
  gsap.set('.ch2, .ch3, .ch4, .ch5, .ch6, .ch7', { autoAlpha: 0 });
  gsap.set('.ch3 .leaders path', { drawSVG: '0%' });
  gsap.set('.ch3 .lead, .ch3 circle', { autoAlpha: 0 });
  gsap.set('.ch5 .tagline > *', { autoAlpha: 0, yPercent: 40 });

  // intro (time-based) for chapter 1, after loader
  reveal.then(() => {
    gsap.timeline()
      .from('.ch1 .label', { autoAlpha: 0, y: 10, duration: 0.6, ease: 'xtx' }, 0.1)
      .from(s1.lines, { yPercent: 110, duration: 0.9, stagger: 0.08, ease: 'xtx' }, 0.15)
      .fromTo('.ch1 h1', { '--stretch': '100%' }, { '--stretch': '125%', duration: 1.2, ease: 'xtx' }, 0.15);
  });

  /* ---------- master timeline ---------- */
  // film position as 0..1 so it survives a switch between the 1200- and 600-frame sets
  const START = player ? 16 / 1199 : 0; // skip the film's fade-from-black
  const proxy = { f: START, depth: 0 };
  if (player) player.current = player.target = START * (player.count - 1);
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: hero, pin: true, scrub: reduced ? false : true, anticipatePin: 1,
      start: 'top top', end: mobile ? '+=500%' : '+=700%',
      onUpdate: (self) => {
        const p = self.progress;
        if (player) player.target = proxy.f * (player.count - 1);
        else {
          const idx = Math.min(6, Math.floor(p * 7));
          hero.querySelectorAll<HTMLImageElement>('.hero__posters img').forEach((img, i) => gsap.to(img, { opacity: i === idx ? 1 : 0, duration: 0.6, overwrite: true }));
        }
        // only touch the DOM when a value actually changes
        const set = (el: HTMLElement, v: string) => { if (el.textContent !== v) el.textContent = v; };
        set(time, `00:${String(Math.floor(p * 50)).padStart(2, '0')} / 00:50`);
        set(gaugeFt, Math.round(proxy.depth).toLocaleString('en-US'));
        set(gaugeTag, proxy.depth >= 4974 ? 'TD' : proxy.depth > 2000 ? 'ROTARY' : proxy.depth > 0 ? 'COIL PRE-COLLAR' : '');
        const td = proxy.depth >= 4974;
        if (gauge.classList.contains('is-td') !== td) gauge.classList.toggle('is-td', td);
        const hintOp = p > 0.02 ? '0' : '1';
        if (hint.style.opacity !== hintOp) hint.style.opacity = hintOp;
      },
    },
  });
  tl.to(proxy, { f: 1, duration: 1 }, 0);

  const D = 0.02; // fade length
  // 1 · 0–8 %
  tl.to('.ch1', { autoAlpha: 0, y: -60, duration: 0.03 }, 0.05);
  // 2 · 8–20 %
  tl.to('.ch2', { autoAlpha: 1, duration: 0.001 }, 0.085)
    .from(s2.lines, { yPercent: 110, duration: 0.03, stagger: 0.01 }, 0.085)
    .from('.ch2 .chip', { xPercent: -60, autoAlpha: 0, duration: 0.03 }, 0.1)
    .to('.ch2', { autoAlpha: 0, y: -40, duration: D }, 0.18);
  // 3 · 20–32 %
  tl.to('.ch3', { autoAlpha: 1, duration: 0.001 }, 0.2)
    .to('.ch3 circle', { autoAlpha: 1, duration: 0.01, stagger: 0.008 }, 0.2)
    .to('.ch3 .leaders path', { drawSVG: '100%', duration: 0.04, stagger: 0.012 }, 0.205)
    .to('.ch3 .lead', { autoAlpha: 1, x: 0, duration: 0.02, stagger: 0.012 }, 0.235)
    .to('.ch3 .leaders path', { drawSVG: '100% 100%', duration: 0.025, stagger: 0.005 }, 0.295)
    .to('.ch3 .lead, .ch3 circle', { autoAlpha: 0, duration: 0.02 }, 0.295);
  // 4 · 32–42 %
  const crew = { n: 18 };
  const crewEl = $('#crewNum');
  tl.to('.ch4', { autoAlpha: 1, duration: 0.015 }, 0.325)
    .to(crew, { n: 6, duration: 0.06, ease: 'power1.inOut', onUpdate: () => (crewEl.textContent = String(Math.round(crew.n))) }, 0.335)
    .to('.ch4', { autoAlpha: 0, duration: D }, 0.405);
  // 5 · 42–60 %
  tl.to('.ch5', { autoAlpha: 1, duration: 0.001 }, 0.43)
    .to('.ch5 .tagline > *', { autoAlpha: 1, yPercent: 0, duration: 0.02, stagger: 0.012 }, 0.43)
    .to('.letterbox--t', { yPercent: -100, duration: 0.08, ease: 'power2.inOut' }, 0.46)
    .to('.letterbox--b', { yPercent: 100, duration: 0.08, ease: 'power2.inOut' }, 0.46)
    .to('.ch5', { autoAlpha: 0, scale: 1.04, duration: D }, 0.575);
  // 6 · 60–82 %
  tl.to('.ch6', { autoAlpha: 1, duration: 0.015 }, 0.6)
    .to(proxy, { depth: 2000, duration: 0.22 }, 0.6)
    .to('.slot__reel', { yPercent: -50, duration: 0.02, ease: 'back.inOut(2)' }, 0.72)
    .to('.ch6', { autoAlpha: 0, duration: D }, 0.8);
  // 7 · 82–100 %
  tl.to(proxy, { depth: 4975, duration: 0.13 }, 0.82)
    .to('.ch7', { autoAlpha: 1, duration: 0.001 }, 0.86)
    .from(s7.lines, { yPercent: 110, duration: 0.04, stagger: 0.01 }, 0.86)
    .fromTo('.ch7 h2', { '--stretch': '100%' }, { '--stretch': '125%', duration: 0.06 }, 0.86)
    .to('#heroDim', { opacity: 0.75, duration: 0.06 }, 0.94) // not to full black: the next section rises over a faint film
    .to('.ch7, .hint, .hero__time', { autoAlpha: 0, duration: 0.03 }, 0.97);

  /* ---------- ambient audio (off by default) ---------- */
  const btn = $('#audioBtn');
  let audio: HTMLAudioElement | null = null;
  btn.addEventListener('click', () => {
    audio ??= Object.assign(new Audio('/media/audio/ambience.mp3'), { loop: true, volume: 0.35 });
    const on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('span')!.textContent = on ? 'ON' : 'OFF';
    on ? audio.play().catch(() => {}) : audio.pause();
  });

  ScrollTrigger.refresh();
  return reveal;
}
