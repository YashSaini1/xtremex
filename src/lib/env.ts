// Shared environment flags + GSAP registration.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { Flip } from 'gsap/Flip';
import { Observer } from 'gsap/Observer';
import { CustomEase } from 'gsap/CustomEase';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, Observer, CustomEase, DrawSVGPlugin);
CustomEase.create('xtx', '0.22, 1, 0.36, 1');

const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const saveData = !!nav.connection?.saveData;
export const finePointer = matchMedia('(pointer: fine)').matches;
export const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
export const isMobile = () => innerWidth < 768;

export function webglOK(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export { gsap, ScrollTrigger, SplitText, Flip, Observer, DrawSVGPlugin };
