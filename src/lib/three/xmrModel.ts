// XMR-001 procedural model, ported from assets-src/3d/xmr-scene-starter.html (rig only, no earth diorama).
// Named part groups: trailer, reel, mast, topdrive, injector, gooseneck, cabin — each with an explode offset.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function tex(w: number, h: number, fn: (g: CanvasRenderingContext2D, w: number, h: number) => void, rep?: [number, number]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}

export interface XmrModel {
  rig: THREE.Group;
  parts: Record<string, THREE.Group>;
  anchors: Record<string, THREE.Vector3>;
  update: (t: number, explode: number) => void;
}

export function buildXmr(): XmrModel {
  const MX = 3.2;
  const white = new THREE.MeshPhysicalMaterial({ color: 0xeeeeea, roughness: 0.38, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const teal = new THREE.MeshPhysicalMaterial({ color: 0x0f8797, roughness: 0.3, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: 0.55, metalness: 0.5 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xb8bfc4, roughness: 0.22, metalness: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.85 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1418, roughness: 0.05, metalness: 0.2, emissive: 0xffc98a, emissiveIntensity: 0.55, clearcoat: 1 });
  const grate = new THREE.MeshStandardMaterial({ color: 0xd4a62a, roughness: 0.6, metalness: 0.4 });
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff4e0 });

  const parts: Record<string, THREE.Group> = {};
  const rig = new THREE.Group();
  const grp = (name: string, ex: [number, number, number]) => { const g = new THREE.Group(); g.name = name; g.userData.ex = new THREE.Vector3(...ex); rig.add(g); parts[name] = g; return g; };
  const rb = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, r = 0.06) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m;
  };
  const cy = (r: number, h: number, mat: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, rx = 0, rz = 0, seg = 28) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; p.add(m); return m;
  };
  const rod = (a: number[], b: number[], r: number, mat: THREE.Material, p: THREE.Object3D) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; p.add(m); return m;
  };

  // trailer
  const T = grp('trailer', [0, -1.2, 0]);
  rb(19, 0.9, 4.4, white, 0, 1.45, 0, T, 0.12); rb(19.4, 0.32, 4.6, dark, 0, 0.86, 0, T, 0.08);
  for (const x of [-7.4, -6, 5.8, 7.2]) for (const z of [-1.95, 1.95]) { cy(0.66, 0.5, rubber, x, 0.66, z, T, Math.PI / 2, 0, 32); cy(0.36, 0.52, steel, x, 0.66, z, T, Math.PI / 2, 0, 24); }
  for (const x of [-8.6, 8.6]) for (const z of [-2.3, 2.3]) { cy(0.12, 1.1, steel, x, 0.4, z, T); rb(0.5, 0.08, 0.5, dark, x, -0.12, z, T, 0.02); }
  rb(18.6, 0.06, 4.2, grate, 0, 1.93, 0, T, 0.02);
  for (const z of [-2.15, 2.15]) { rod([-9.2, 2, z], [9.2, 2, z], 0.03, steel, T); rod([-9.2, 3.05, z], [9.2, 3.05, z], 0.035, white, T); for (let x = -9; x <= 9.1; x += 1.5) rod([x, 1.95, z], [x, 3.05, z], 0.03, white, T); }
  for (let i = 0; i < 6; i++) rb(1, 0.06, 0.32, grate, -1.2, 1.75 - i * 0.3, 2.5 + i * 0.26, T, 0.01);
  const ventTex = tex(256, 128, (g, w, h) => { g.fillStyle = '#e8e8e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#9aa0a4'; for (let y = 12; y < h - 10; y += 9) g.fillRect(14, y, w - 28, 4); });
  const ventM = new THREE.MeshPhysicalMaterial({ map: ventTex, roughness: 0.45, clearcoat: 0.6 });
  rb(3.6, 2.2, 3.2, ventM, -7.6, 3.0, 0, T, 0.1); rb(2.4, 1.6, 2.6, teal, -4.4, 2.75, -0.4, T, 0.08);
  for (let i = 0; i < 7; i++) cy(0.11, 7.5, steel, 1.2 + (i % 4) * 0.26, 2.25 + Math.floor(i / 4) * 0.22, -1.7, T, 0, Math.PI / 2, 14);

  // coil reel
  const Rg = grp('reel', [-1, 3, -5]);
  const reel = new THREE.Group(); reel.position.set(-4.1, 4.9, 0); Rg.add(reel);
  for (const z of [-1.55, 1.55]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 0.12, 72), teal); f.rotation.x = Math.PI / 2; f.position.z = z; f.castShadow = true; reel.add(f);
    const rimT = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.07, 10, 96), white); rimT.position.z = z * 1.04; reel.add(rimT);
    for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new RoundedBoxGeometry(0.16, 5.9, 0.14, 2, 0.03), white); s.rotation.z = (k * Math.PI) / 10; s.position.z = z * 1.06; reel.add(s); }
  }
  const coilTex = tex(1024, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5a6166'); gr.addColorStop(0.5, '#c4ccd0'); gr.addColorStop(1, '#4a5054'); for (let x = 0; x < w; x += 12) { g.fillStyle = gr; g.fillRect(x, 0, 10, h); g.fillStyle = '#1a1d20'; g.fillRect(x + 10, 0, 2, h); } }, [1, 1]);
  const wound = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 2.98, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: coilTex, metalness: 0.9, roughness: 0.28, clearcoat: 0.5 }));
  wound.rotation.x = Math.PI / 2; reel.add(wound);
  cy(0.4, 3.6, steel, 0, 0, 0, reel, Math.PI / 2, 0, 24);
  rb(1.1, 3, 0.5, white, -4.1, 3.4, -1.95, Rg, 0.06); rb(1.1, 3, 0.5, white, -4.1, 3.4, 1.95, Rg, 0.06);

  // mast
  const M = grp('mast', [0, 3.5, 0]);
  for (const dx of [-0.6, 0.6]) for (const dz of [-0.6, 0.6]) rb(0.24, 15.6, 0.24, white, MX + dx, 9.9, dz, M, 0.05);
  for (let y = 2.6; y < 17.2; y += 1.1) {
    for (const z of [-0.6, 0.6]) rod([MX - 0.6, y, z], [MX + 0.6, y, z], 0.045, white, M);
    for (const x of [-0.6, 0.6]) rod([MX + x, y, -0.6], [MX + x, y, 0.6], 0.045, white, M);
    rod([MX - 0.6, y, 0.6], [MX + 0.6, y + 1.1, 0.6], 0.035, white, M); rod([MX + 0.6, y, -0.6], [MX - 0.6, y + 1.1, -0.6], 0.035, white, M);
  }
  rb(2.1, 1, 2.1, white, MX, 18.1, 0, M, 0.1); rb(2.5, 0.2, 2.5, steel, MX, 18.7, 0, M, 0.05);
  rb(0.18, 14, 0.12, steel, MX + 0.72, 10, 0, M, 0.03);
  const lamps: THREE.Mesh[] = [];
  for (const y of [6.5, 10.5, 14.5, 17.6]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), lampM); l.position.set(MX + 0.85, y, 0.75); M.add(l); lamps.push(l); }
  const mastLight = new THREE.PointLight(0xffe7c4, 18, 16, 1.8); mastLight.position.set(MX + 2, 16, 2); M.add(mastLight);

  // top drive
  const TDg = grp('topdrive', [3.5, 2, 3]);
  const topDrive = new THREE.Group(); TDg.add(topDrive);
  rb(1.6, 1.8, 1.6, teal, MX, 0, 0, topDrive, 0.14); rb(1.1, 0.5, 1.1, dark, MX, 1.05, 0, topDrive, 0.08);
  for (const z of [-0.85, 0.85]) rb(0.2, 1.3, 0.5, steel, MX, 0, z, topDrive, 0.05);
  const quill = cy(0.16, 1.2, steel, MX, -1.4, 0, topDrive, 0, 0, 24);
  topDrive.position.y = 12.5;

  // injector head
  const INg = grp('injector', [3.5, -0.5, -3]);
  rb(1.9, 2.1, 1.5, teal, MX, 5.0, 0, INg, 0.14); rb(2.3, 0.28, 1.8, steel, MX, 6.2, 0, INg, 0.05);
  const chain: THREE.Mesh[] = [];
  for (const sx of [-1.02, 1.02]) for (let k = 0; k < 10; k++) { const b = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.16, 0.5, 2, 0.03), dark); b.position.set(MX + sx, 4.2, 0); INg.add(b); chain.push(b); }
  for (const s of [-1, 1]) cy(0.11, 1.6, steel, MX + s * 0.65, 3.5, 0.62, INg);

  // gooseneck + tubing
  const Gg = grp('gooseneck', [-0.5, 4, 2.5]);
  const gc = new THREE.CatmullRomCurve3([new THREE.Vector3(-4.1, 7.4, 0), new THREE.Vector3(-2.2, 10.2, 0), new THREE.Vector3(0.8, 11.4, 0), new THREE.Vector3(2.6, 9.6, 0), new THREE.Vector3(MX, 7.4, 0), new THREE.Vector3(MX, 6.2, 0)]);
  for (const z of [-0.35, 0.35]) { const off = new THREE.CatmullRomCurve3(gc.points.slice(1, 5).map((p) => p.clone().add(new THREE.Vector3(0, 0.35, z)))); Gg.add(new THREE.Mesh(new THREE.TubeGeometry(off, 60, 0.09, 10), teal)); }
  for (let i = 1; i <= 12; i++) { const p = gc.getPoint(0.15 + i * 0.05); rod([p.x, p.y + 0.35, -0.35], [p.x, p.y + 0.35, 0.35], 0.05, teal, Gg); }
  const flowTex = tex(512, 32, (g, w, h) => { g.fillStyle = '#9fa7ab'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { const gr = g.createLinearGradient(x, 0, x + 64, 0); gr.addColorStop(0, 'rgba(22,185,204,0)'); gr.addColorStop(0.5, 'rgba(120,240,250,1)'); gr.addColorStop(1, 'rgba(22,185,204,0)'); g.fillStyle = gr; g.fillRect(x, 0, 64, h); } }, [6, 1]);
  const tubeM = new THREE.MeshPhysicalMaterial({ color: 0xcfd6da, metalness: 0.95, roughness: 0.18, emissive: 0xffffff, emissiveMap: flowTex, emissiveIntensity: 0.45 });
  Gg.add(new THREE.Mesh(new THREE.TubeGeometry(gc, 160, 0.1, 14), tubeM));

  // cabin
  const Cg = grp('cabin', [2.5, 0.5, 5]);
  rb(3.6, 2.9, 3.8, white, 7.6, 3.4, 0, Cg, 0.18); rb(4.3, 0.18, 4.2, steel, 7.6, 4.95, 0, Cg, 0.05);
  rb(2.2, 1, 0.06, glass, 7.3, 3.9, 1.91, Cg, 0.02); rb(0.06, 1, 2.4, glass, 9.42, 3.9, 0, Cg, 0.02); rb(0.06, 1.7, 0.9, dark, 5.79, 3.0, 1.2, Cg, 0.02);
  rb(0.7, 0.35, 0.5, dark, 7.0, 5.25, -0.8, Cg, 0.06);

  const anchors: Record<string, THREE.Vector3> = {
    trailer: new THREE.Vector3(0, 1.5, 2.3), reel: new THREE.Vector3(-4.1, 8, 0), mast: new THREE.Vector3(MX, 17, 0),
    topdrive: new THREE.Vector3(MX, 13.4, 0), injector: new THREE.Vector3(MX, 5.2, 0), gooseneck: new THREE.Vector3(0.8, 11.6, 0), cabin: new THREE.Vector3(7.6, 5, 0),
  };
  const base: Record<string, THREE.Vector3> = {};
  for (const k in parts) base[k] = parts[k].position.clone();

  const update = (t: number, ex: number) => {
    reel.rotation.z = -t * 0.55;
    flowTex.offset.x = -t * 0.9;
    topDrive.position.y = 12.5 + Math.sin(t * 0.4) * 1.2;
    quill.rotation.y = t * 6;
    chain.forEach((b, i) => { const ph = ((i % 10) / 10 + t * 0.35) % 1; b.position.y = i < 10 ? 4.1 + ph * 1.8 : 5.9 - ph * 1.8; });
    lamps.forEach((l, i) => l.scale.setScalar(1 + 0.15 * Math.sin(t * 3 + i)));
    for (const k in parts) parts[k].position.copy(base[k]).addScaledVector(parts[k].userData.ex, ex);
  };
  return { rig, parts, anchors, update };
}
