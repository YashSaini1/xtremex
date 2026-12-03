// §11.2 Procedural core sample: cylinder with a generated strata texture (stand-in for TEX-01),
// rotation tied to scroll progress through the §5.3 track.
import * as THREE from 'three';

function strataTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 512;
  const g = c.getContext('2d')!;
  // bands along the core's length (canvas y = core height)
  const bands: [number, string][] = [[0, '#b8946a'], [0.18, '#8d7a62'], [0.36, '#6f6a64'], [0.52, '#3a3d40'], [0.68, '#55605a'], [0.82, '#1d4b50'], [1, '#1d4b50']];
  for (let i = 0; i < bands.length - 1; i++) {
    g.fillStyle = bands[i][1];
    g.fillRect(0, bands[i][0] * 512, 2048, (bands[i + 1][0] - bands[i][0]) * 512 + 1);
  }
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40000; i++) { const v = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * 0.1})`; g.fillRect(r() * 2048, r() * 512, 2, 2); }
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${180 + r() * 60 | 0},${170 + r() * 50 | 0},${150 + r() * 40 | 0},.5)`; g.beginPath(); g.ellipse(r() * 2048, 0.36 * 512 + r() * 0.16 * 512, 3 + r() * 8, 2 + r() * 5, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${40 + r() * 40 | 0},${200 + r() * 55 | 0},${200 + r() * 55 | 0},${0.3 + r() * 0.6})`; g.beginPath(); g.arc(r() * 2048, 0.82 * 512 + r() * 0.18 * 512, 0.8 + r() * 3, 0, 7); g.fill(); }
  for (let k = 0; k < 18; k++) { g.strokeStyle = 'rgba(80,230,240,.55)'; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * 2048, y = 0.8 * 512; g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (r() - 0.5) * 80; y += r() * 14; g.lineTo(x, y); } g.stroke(); }
  [0.18, 0.36, 0.52, 0.68, 0.82].forEach((b) => { g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, b * 512, 2048, 2); });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function initCore(canvas: HTMLCanvasElement, progress: () => number) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(0, 0.5, 13);
  cam.lookAt(0, 0, 0);
  const mat = new THREE.MeshPhysicalMaterial({ map: strataTexture(), roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.4 });
  // TEX-01 (generated, seamless): bands run along the core's length (texture v), tiles around it (u)
  new THREE.TextureLoader().load('/media/3d/tex-01-core-strata-512x2048-vertical.webp', (t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(2, 1);
    mat.map?.dispose(); mat.map = t; mat.needsUpdate = true;
  });
  const ends = new THREE.MeshStandardMaterial({ color: 0x2a2f31, roughness: 0.9 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 8, 128, 1), [mat, ends, ends]);
  const tilt = new THREE.Group();
  tilt.rotation.z = Math.PI / 2 - 0.22;
  tilt.rotation.x = 0.3;
  tilt.add(core);
  S.add(tilt);
  S.add(new THREE.HemisphereLight(0xdfe8ec, 0x0b0c0e, 0.6));
  const key = new THREE.DirectionalLight(0xfff1e2, 2.2); key.position.set(4, 6, 6); S.add(key);
  const rim = new THREE.DirectionalLight(0x16b9cc, 3.2); rim.position.set(-5, 2, -6); S.add(rim);
  const rim2 = new THREE.PointLight(0x16b9cc, 30, 12); rim2.position.set(0, -3, 2); S.add(rim2);

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    R.setSize(r.width, r.height, false);
    cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
    cam.position.z = cam.aspect < 1 ? 20 : 13;
  };
  resize(); addEventListener('resize', resize);
  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  let rot = 0;
  R.setAnimationLoop((t) => {
    if (!visible) return;
    const target = progress() * Math.PI * 4;
    rot += (target - rot) * 0.08;
    core.rotation.y = rot + t * 0.0001;
    R.render(S, cam);
  });
}
