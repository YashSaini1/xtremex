import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/inter-tight';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/instrument-serif/400-italic.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/hero.css';
import './styles/sections.css';

import { ScrollTrigger, reduced, lowEnd } from './lib/env';
import { initSmooth } from './lib/smooth';
import { initCursor, initMagnetic, initHeadings, initCounters, initHeader, initVideos } from './lib/ui';
import { initHero } from './sections/hero';
import { initWhy } from './sections/why';
import { initResults } from './sections/results';
import { initModes } from './sections/modes';
import { initExplore } from './sections/explore';
import { initIntel } from './sections/intel';
import { initFootprint } from './sections/footprint';
import { initArchive } from './sections/archive';
import { initPedigree } from './sections/pedigree';
import { initPartner, initFooter } from './sections/footer';
import { initShaders } from './lib/shader';

history.scrollRestoration = 'manual';
scrollTo(0, 0);

initSmooth();
// order matters: pinned sections top → bottom so ScrollTrigger computes spacing correctly
initHero();
initWhy();
initResults();
initModes();
initExplore();
initIntel();
initFootprint();
initArchive();
initPedigree();
initPartner();
initFooter();

initHeadings();
initCounters(document.getElementById('results')!);
initHeader();
initVideos();
initCursor();
initMagnetic();
if (!reduced && !lowEnd) initShaders();

// page-progress rail (gauge fill)
const fill = document.getElementById('gaugeFill')!;
const vertical = () => innerWidth >= 1024;
ScrollTrigger.create({
  start: 0, end: 'max',
  onUpdate: (s) => { fill.style.transform = vertical() ? `scaleY(${s.progress})` : `scaleX(${s.progress})`; },
});

document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
