// §5.5 Telemetry console (illustrative) streaming while in view; tilt cards with specular.
import { ScrollTrigger, reduced, finePointer, gsap } from '../lib/env';

export function initIntel() {
  const body = document.getElementById('consoleBody')!;
  const clock = document.getElementById('clock')!;
  let depth = 3412.0, n = 0, timer = 0;
  const pad = (x: number) => String(x).padStart(2, '0');
  const now = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const flags = ['WOB TREND ↑ · ALERT SENT TO RIG + OFFICE', 'PRESSURE SPIKE · DRILLER NOTIFIED', 'ROP DROP · FORMATION CHANGE FLAGGED', 'HOURLY FULL-HOLE RE-ANALYSIS COMPLETE'];
  const line = () => {
    n++;
    const row = document.createElement('div');
    if (n % 9 === 0) {
      row.className = 'console__row flag';
      row.innerHTML = `<span>${now()}</span><span>▲ ${flags[(n / 9) % flags.length | 0]}</span>`;
    } else {
      const rop = 14 + Math.random() * 8;
      depth += rop / 3600 * 6;
      row.className = 'console__row';
      row.innerHTML = `<span>${now()}</span><span>${depth.toFixed(1)}</span><span>${rop.toFixed(1)}</span><span>${(8 + Math.random() * 3).toFixed(1)}</span><span>${Math.round(1180 + Math.random() * 90)}</span>`;
    }
    body.appendChild(row);
    while (body.children.length > 16) body.firstChild!.remove();
    clock.textContent = now();
  };
  for (let i = 0; i < 8; i++) line();
  const start = () => { if (!timer) timer = window.setInterval(line, reduced ? 2000 : 650); };
  const stop = () => { clearInterval(timer); timer = 0; };
  ScrollTrigger.create({ trigger: '#console', start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? start() : stop()) });

  if (finePointer && !reduced) {
    document.querySelectorAll<HTMLElement>('.tilt').forEach((c) => {
      const rx = gsap.quickTo(c, 'rotationX', { duration: 0.3 }), ry = gsap.quickTo(c, 'rotationY', { duration: 0.3 });
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        rx((0.5 - y) * 6); ry((x - 0.5) * 6);
        c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
      });
      c.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }
  gsap.from('.cap', { y: 40, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: 'xtx', scrollTrigger: { trigger: '.caps', start: 'top 85%', once: true } });
}
