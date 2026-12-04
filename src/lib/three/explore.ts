// §5.4 WebGL stage: orbit + explode driven by scroll, drag-rotate with inertia, fly-to + teal rim on parts.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildXmr } from './xmrModel';

export interface ExploreAPI {
  setScroll: (p: number) => void;
  focus: (part: string | null) => void;
  project: (part: string) => { x: number; y: number } | null;
  dispose: () => void;
}

export function initExplore(canvas: HTMLCanvasElement, onHover: (part: string | null) => void, onPick: (part: string) => void): ExploreAPI {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene();
  S.fog = new THREE.Fog(0x07080a, 70, 150);
  const pm = new THREE.PMREMGenerator(R);
  S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  S.environmentIntensity = 0.35;
  S.add(new THREE.HemisphereLight(0x9fb4c8, 0x0b0c0e, 0.3));
  const key = new THREE.DirectionalLight(0xfff1e2, 2.1); key.position.set(22, 34, 26); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 120 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
  S.add(key);
  const rimA = new THREE.DirectionalLight(0x6fe6f5, 1.6); rimA.position.set(-30, 14, -22); S.add(rimA);
  const rimB = new THREE.DirectionalLight(0xffb27a, 0.7); rimB.position.set(30, 6, -30); S.add(rimB);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 96), new THREE.MeshPhysicalMaterial({ color: 0x0b0c0e, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(16, 16.1, 160), new THREE.MeshBasicMaterial({ color: 0x16b9cc, transparent: true, opacity: 0.5 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; S.add(ring);

  const xmr = buildXmr();
  const holder = new THREE.Group(); holder.add(xmr.rig); S.add(holder);
  xmr.rig.position.set(-1.6, 0, 0);

  // teal fresnel rim for highlighted part
  const rimUniform = { value: 0 };
  const highlighted = new Set<THREE.Material>();
  const partMats: Record<string, THREE.Material[]> = {};
  for (const k in xmr.parts) {
    partMats[k] = [];
    xmr.parts[k].traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.userData.rim = { value: 0 };
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uRim = mat.userData.rim;
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uRim;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2);\ntotalEmissiveRadiance += vec3(0.086,0.725,0.8) * fr * uRim * 2.2 + vec3(0.086,0.725,0.8) * uRim * 0.12;');
      };
      m.material = mat; m.userData.part = k;
      partMats[k].push(mat);
    });
  }
  void rimUniform; void highlighted;

  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 400);
  const look = new THREE.Vector3(0, 8, 0);
  const lookTarget = look.clone();
  let radius = 52, radiusTarget = 52, height = 14, heightTarget = 14;
  let yaw = 0.7, yawVel = 0, dragYaw = 0;
  let scrollP = 0, explode = 0;
  let fit = 1; // pull the camera back on narrow (portrait) stages so the whole rig fits across
  let focusPart: string | null = null;
  let hoverPart: string | null = null;

  const resize = () => {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    R.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
    fit = Math.max(1, 0.95 / cam.aspect);
    // wide screens: the heading and part list sit on the left, so shift the stage right to keep them off the model
    if (cam.aspect > 1.2) cam.setViewOffset(r.width, r.height, -r.width * 0.14, 0, r.width, r.height);
    else cam.clearViewOffset();
  };
  resize(); addEventListener('resize', resize);

  // drag rotate with inertia (limited)
  let dragging = false, lastX = 0, moved = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); yawVel = dx * 0.004; dragYaw = THREE.MathUtils.clamp(dragYaw + dx * 0.006, -1.4, 1.4); return; }
    const p = pick(e); if (p !== hoverPart) { hoverPart = p; onHover(p); canvas.style.cursor = p ? 'pointer' : ''; }
  });
  canvas.addEventListener('pointerup', (e) => { dragging = false; if (moved < 5) { const p = pick(e); if (p) onPick(p); } });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e: PointerEvent): string | null {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObject(xmr.rig, true).find((h) => h.object.userData.part && h.object.userData.part !== 'trailer');
    return (hit?.object.userData.part as string) ?? null;
  }

  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();
  R.setAnimationLoop(() => {
    if (!visible) { clock.getDelta(); return; }
    const t = clock.getElapsedTime();
    // scroll choreography: 0–.35 orbit, .35–.6 explode, .6–.85 hold, .85–1 reassemble
    const ss = (a: number, b: number, x: number) => { const k = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    const exTarget = focusPart ? 0.35 : ss(0.32, 0.55, scrollP) * (1 - ss(0.8, 0.97, scrollP));
    explode += (exTarget - explode) * 0.08;
    xmr.update(t, explode);
    if (!dragging) { dragYaw += yawVel; yawVel *= 0.92; dragYaw = THREE.MathUtils.clamp(dragYaw, -1.4, 1.4); }
    const baseYaw = 0.75 - scrollP * 1.6;
    yaw += (baseYaw + dragYaw - yaw) * 0.08;
    if (focusPart) {
      const a = xmr.anchors[focusPart].clone().add(xmr.parts[focusPart].userData.ex.clone().multiplyScalar(explode));
      xmr.rig.localToWorld(tmp.copy(a));
      lookTarget.copy(tmp); radiusTarget = 22 * Math.min(fit, 1.5); heightTarget = tmp.y + 2;
      // portrait: the fact card covers the bottom of the stage, so aim below the part to lift it into view
      if (fit > 1) lookTarget.y -= radiusTarget * 0.12;
    } else {
      lookTarget.set(0, 7.5 + explode * 2, 0); radiusTarget = (52 + explode * 8) * fit; heightTarget = 12 + explode * 4;
    }
    look.lerp(lookTarget, 0.06); radius += (radiusTarget - radius) * 0.06; height += (heightTarget - height) * 0.06;
    cam.position.set(look.x + Math.sin(yaw) * radius, height, look.z + Math.cos(yaw) * radius);
    cam.lookAt(look);
    for (const k in partMats) {
      const on = k === focusPart || k === hoverPart;
      for (const m of partMats[k]) { const u = m.userData.rim; u.value += ((on ? 1 : 0) - u.value) * 0.12; }
    }
    ring.material.opacity = 0.35 + 0.2 * Math.sin(t * 1.2);
    R.render(S, cam);
  });

  return {
    setScroll: (p) => (scrollP = p),
    focus: (p) => (focusPart = p),
    project: (part) => {
      const a = xmr.anchors[part]; if (!a) return null;
      const w = a.clone().add(xmr.parts[part].userData.ex.clone().multiplyScalar(explode));
      xmr.rig.localToWorld(w);
      w.project(cam);
      if (w.z > 1) return null;
      return { x: (w.x + 1) / 2, y: (1 - w.y) / 2 };
    },
    dispose: () => R.setAnimationLoop(null),
  };
}
