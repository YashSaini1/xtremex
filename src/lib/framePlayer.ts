// Image-sequence player on <canvas>.
// Two caches so scrubbing never waits on the network or a slow decode:
//  1. blobs   — every frame's compressed bytes, fetched progressively (skeleton first, then
//               nearest the playhead), kept for the whole session (cheap: ~50 KB each).
//  2. bitmaps — decoded ImageBitmaps in a bounded window around the playhead, decoded ahead
//               in the scroll direction and evicted by distance.
export interface FramePlayerOpts {
  count: number;
  url: (i: number) => string; // i is 1-based
  maxBitmaps?: number;
  skeletonStep?: number;
  /** Parallel downloads. Each frame is latency-bound (~0.4 s to first byte on a CDN), so over
   *  HTTP/2 throughput scales with this number: 6 ≈ 12 frames/s, 24 ≈ 24, 48 ≈ 53 on Netlify. */
  parallel?: number;
}

interface GlState {
  gl: WebGL2RenderingContext;
  tex: WebGLTexture;
  uTexSize: WebGLUniformLocation;
  uOutSize: WebGLUniformLocation;
  lost: boolean;
}

const VS_SRC = `#version 300 es
in vec2 p;
out vec2 vUv;
void main() {
  vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FS_SRC = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexSize;
uniform vec2 uOutSize;
in vec2 vUv;
out vec4 fragColor;

// 5-tap Catmull-Rom interpolation: avoids B-spline blur and bilinear stair-stepping
vec3 sampleCatmullRom(vec2 uv) {
  vec2 pos = uv * uTexSize;
  vec2 tc = floor(pos - 0.5) + 0.5;
  vec2 f = pos - tc;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = f2 - 0.5 * (f3 + f);
  vec2 w1 = 1.5 * f3 - 2.5 * f2 + 1.0;
  vec2 w3 = 0.5 * (f3 - f2);
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 w12 = w1 + w2;
  vec2 tc0 = (tc - 1.0) / uTexSize;
  vec2 tc3 = (tc + 2.0) / uTexSize;
  vec2 tc12 = (tc + w2 / w12) / uTexSize;

  vec3 res = vec3(0.0);
  res += texture(uTex, vec2(tc12.x, tc0.y)).rgb * (w12.x * w0.y);
  res += texture(uTex, vec2(tc0.x, tc12.y)).rgb * (w0.x * w12.y);
  res += texture(uTex, vec2(tc12.x, tc12.y)).rgb * (w12.x * w12.y);
  res += texture(uTex, vec2(tc3.x, tc12.y)).rgb * (w3.x * w12.y);
  res += texture(uTex, vec2(tc12.x, tc3.y)).rgb * (w12.x * w3.y);
  float wSum = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
  return res / wSum;
}

void main() {
  float outAspect = uOutSize.x / uOutSize.y;
  float texAspect = uTexSize.x / uTexSize.y;
  vec2 uv = vUv;
  if (outAspect < texAspect) uv.x = (uv.x - 0.5) * (outAspect / texAspect) + 0.5;
  else uv.y = (uv.y - 0.5) * (texAspect / outAspect) + 0.5;

  vec3 c = sampleCatmullRom(uv);
  float scale = max(uOutSize.x / uTexSize.x, uOutSize.y / uTexSize.y);
  if (scale > 1.25) {
    // Subtle contrast-adaptive sharpening (CAS) to restore crisp edges when upscaling
    vec2 px = 1.2 / uOutSize;
    vec3 n = texture(uTex, uv + vec2(0.0, -px.y)).rgb;
    vec3 s = texture(uTex, uv + vec2(0.0, px.y)).rgb;
    vec3 w = texture(uTex, uv + vec2(-px.x, 0.0)).rgb;
    vec3 e = texture(uTex, uv + vec2(px.x, 0.0)).rgb;
    vec3 mn = min(c, min(min(n, s), min(w, e)));
    vec3 mx = max(c, max(max(n, s), max(w, e)));
    vec3 amp = clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0);
    float wt = -0.10 * dot(amp, vec3(0.333));
    c = clamp((c + wt * (n + s + w + e)) / (1.0 + 4.0 * wt), 0.0, 1.0);
  }
  fragColor = vec4(c, 1.0);
}`;

function initGl(canvas: HTMLCanvasElement): GlState | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vs = compile(gl.VERTEX_SHADER, VS_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uTexSize = gl.getUniformLocation(prog, 'uTexSize');
  const uOutSize = gl.getUniformLocation(prog, 'uOutSize');
  if (!uTexSize || !uOutSize) return null;

  return { gl, tex, uTexSize, uOutSize, lost: false };
}

export class FramePlayer {
  count: number;
  target = 0;
  current = 0;
  loadedCount = 0;
  onProgress?: (loaded: number) => void;

  private glState: GlState | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private blobs: (Blob | undefined)[];
  private fetching = new Set<number>();
  private fetchQueue: number[] = [];
  private fetchActive = 0;
  private retries: Uint8Array;
  private bitmaps = new Map<number, ImageBitmap>();
  private decoding = new Set<number>();
  private decodeActive = 0;
  private drawn = -1;
  private revealed = false;
  private dir = 1;
  private lastTarget = 0;
  private w = 0;
  private h = 0;
  private fw = 0;
  private fh = 0;
  private maxBitmaps: number;
  private parallel: number;
  private gen = 0; // bumped by setSource so stale fetches/decodes are dropped
  private first = 60;

  constructor(private canvas: HTMLCanvasElement, private opts: FramePlayerOpts) {
    this.count = opts.count;
    this.blobs = new Array(this.count);
    this.retries = new Uint8Array(this.count);
    this.maxBitmaps = opts.maxBitmaps ?? 90;
    this.parallel = opts.parallel ?? 32;

    // Keep poster visible behind canvas until the first frame is actually drawn
    this.canvas.style.opacity = '0';

    this.glState = initGl(canvas);
    if (this.glState) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        if (this.glState) this.glState.lost = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        this.glState = initGl(canvas);
        this.drawn = -1;
      });
    } else {
      this.ctx = canvas.getContext('2d', { alpha: false });
    }

    this.resize();
    let t = 0;
    const onResize = () => { clearTimeout(t); t = window.setTimeout(() => this.resize(), 80); };
    addEventListener('resize', onResize);
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(onResize).observe(canvas);
    }
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;

    const rawDpr = devicePixelRatio || 1;
    // Allow up to 3x DPR on mobile so phones render crisp native pixels instead of upscaling 2x -> 3x
    const maxDpr = r.width < 768 ? 3 : 2;
    const dpr = Math.min(rawDpr, maxDpr);

    let nw: number;
    let nh: number;

    if (this.glState) {
      // WebGL2 renders on GPU: use full native DPR, capping only huge >4.2 MP desktop viewports
      let k = dpr;
      const px = r.width * k * r.height * k;
      if (px > 4_200_000) k *= Math.sqrt(4_200_000 / px);
      nw = Math.max(1, Math.round(r.width * k));
      nh = Math.max(1, Math.round(r.height * k));
    } else {
      // 2D fallback: keep full DPR on mobile (benchmark ~0.3 ms) and cap huge desktop 2D canvases
      let k = dpr;
      if (r.width >= 768 && this.fw && this.fh) {
        k = Math.min(dpr, 1 / Math.max(r.width / this.fw, r.height / this.fh));
      }
      nw = Math.max(1, Math.round(r.width * k));
      nh = Math.max(1, Math.round(r.height * k));
    }

    // Avoid resetting the canvas (which flashes black) when dimensions didn't actually change
    if (nw === this.w && nh === this.h) return;

    this.w = this.canvas.width = nw;
    this.h = this.canvas.height = nh;
    if (this.glState && !this.glState.lost) {
      this.glState.gl.viewport(0, 0, nw, nh);
    } else if (this.ctx) {
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = 'high';
    }

    const prev = this.drawn;
    this.drawn = -1;
    if (prev >= 0 && this.bitmaps.has(prev)) {
      this.draw(this.bitmaps.get(prev)!);
      this.drawn = prev;
    }
  }

  /** Fetch the opening frames around the playhead first, then coarse-to-fine passes over the film. */
  start(first = 60): Promise<void> {
    this.first = first;
    const s0 = Math.max(0, Math.min(this.count - 1, Math.round(this.current)));
    const headEnd = Math.min(this.count, s0 + first);
    const head: number[] = [];
    for (let i = s0; i < headEnd; i++) head.push(i);
    for (let i = 0; i < s0; i++) head.push(i);

    const passes: number[] = [];
    for (const step of [this.opts.skeletonStep ?? 24, 6, 2]) {
      for (let i = headEnd; i < this.count; i += step) passes.push(i);
    }
    this.fetchQueue.push(...head, ...passes);
    this.pumpFetch();
    return new Promise((res) => {
      const check = () => {
        const s = Math.round(this.current);
        if (this.bitmaps.has(s) || this.loadedCount >= Math.min(first, this.count)) res();
        else setTimeout(check, 50);
      };
      check();
    });
  }

  /** Switch to another frame set (e.g. portrait ↔ landscape on rotation), keeping the same
   *  relative position in the film. Everything from the old set is dropped. */
  setSource(count: number, url: (i: number) => string, maxBitmaps = this.maxBitmaps) {
    const rel = this.count > 1 ? this.target / (this.count - 1) : 0;
    this.gen++;
    this.bitmaps.forEach((b) => b.close());
    this.bitmaps.clear();
    this.decoding.clear();
    this.fetching.clear();
    this.decodeActive = this.fetchActive = 0;
    this.fetchQueue = [];
    this.count = count;
    this.opts = { ...this.opts, count, url };
    this.maxBitmaps = maxBitmaps;
    this.blobs = new Array(count);
    this.retries = new Uint8Array(count);
    this.loadedCount = 0;
    this.current = this.target = this.lastTarget = rel * (count - 1);
    this.drawn = -1;
    this.start(this.first);
  }

  /* ---------- network ---------- */
  private pumpFetch() {
    while (this.fetchActive < this.parallel) {
      let i = this.urgentMissingBlob();
      if (i === undefined) {
        i = this.fetchQueue.shift();
        while (i !== undefined && (this.blobs[i] || this.fetching.has(i))) i = this.fetchQueue.shift();
      }
      if (i === undefined) i = this.nextMissingBlob();
      if (i === undefined) return;
      this.fetchOne(i);
    }
  }

  private fetchOne(i: number) {
    const gen = this.gen;
    this.fetching.add(i);
    this.fetchActive++;
    fetch(this.opts.url(i + 1))
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => {
        if (gen !== this.gen) return;
        this.blobs[i] = b;
        this.loadedCount++;
        this.onProgress?.(this.loadedCount);
        this.pumpDecode();
      })
      .catch(() => {
        if (gen !== this.gen) return;
        if (this.retries[i] < 2) {
          this.retries[i]++;
          this.fetchQueue.push(i);
        }
      })
      .finally(() => {
        if (gen !== this.gen) return;
        this.fetching.delete(i);
        this.fetchActive--;
        this.pumpFetch();
      });
  }

  /** Missing frame within ~2.5 s of film ahead (or 0.5 s behind) of the playhead. */
  private urgentMissingBlob(): number | undefined {
    if (this.loadedCount < 30) return undefined;
    const c = Math.round(this.target);
    for (let d = 0; d <= 60; d++) {
      const cands = [c + d * this.dir];
      if (d <= 12) cands.push(c - d * this.dir);
      for (const i of cands) if (i >= 0 && i < this.count && !this.blobs[i] && !this.fetching.has(i)) return i;
    }
    return undefined;
  }

  /** Nearest frame without bytes, looking further ahead in the scroll direction. */
  private nextMissingBlob(): number | undefined {
    const c = Math.round(this.target);
    for (let d = 0; d < this.count; d++) {
      const a = c + d * this.dir, b = c - Math.ceil(d / 3) * this.dir;
      for (const i of [a, b]) if (i >= 0 && i < this.count && !this.blobs[i] && !this.fetching.has(i)) return i;
    }
    return undefined;
  }

  /* ---------- decode ---------- */
  private pumpDecode() {
    while (this.decodeActive < 3) {
      const i = this.nextToDecode();
      if (i === undefined) return;
      this.decodeOne(i);
    }
  }

  private nextToDecode(): number | undefined {
    const c = Math.round(this.target);
    const ahead = Math.round(this.maxBitmaps * 0.65), behind = this.maxBitmaps - ahead;
    for (let d = 0; d <= ahead; d++) {
      const cands = [c + d * this.dir];
      if (d <= behind) cands.push(c - d * this.dir);
      for (const i of cands) {
        if (i < 0 || i >= this.count) continue;
        if (this.blobs[i] && !this.bitmaps.has(i) && !this.decoding.has(i)) return i;
      }
    }
    return undefined;
  }

  private decodeOne(i: number) {
    const gen = this.gen;
    this.decoding.add(i);
    this.decodeActive++;
    createImageBitmap(this.blobs[i]!)
      .then((bmp) => {
        if (gen !== this.gen) { bmp.close(); return; }
        this.bitmaps.set(i, bmp);
        this.evict();
      })
      .catch(() => {})
      .finally(() => {
        if (gen !== this.gen) return;
        this.decoding.delete(i);
        this.decodeActive--;
        this.pumpDecode();
      });
  }

  private evict() {
    if (this.bitmaps.size <= this.maxBitmaps) return;
    const c = this.current;
    const cost = (k: number) => (k - c) * this.dir < 0 ? Math.abs(k - c) * 2 : Math.abs(k - c);
    const keys = [...this.bitmaps.keys()].sort((a, b) => cost(b) - cost(a));
    while (this.bitmaps.size > this.maxBitmaps && keys.length) {
      const k = keys.shift()!;
      if (k === this.drawn) continue;
      this.bitmaps.get(k)!.close();
      this.bitmaps.delete(k);
    }
  }

  private nearestDecoded(i: number): number {
    if (this.bitmaps.has(i)) return i;
    for (let d = 1; d < 60; d++) {
      if (this.bitmaps.has(i - d * this.dir)) return i - d * this.dir;
      if (this.bitmaps.has(i + d * this.dir)) return i + d * this.dir;
    }
    return -1;
  }

  /** Call every animation frame. */
  tick() {
    if (this.target !== this.lastTarget) {
      const nd = this.target > this.lastTarget ? 1 : -1;
      if (nd !== this.dir) this.dir = nd;
      this.lastTarget = this.target;
      this.pumpDecode();
      this.pumpFetch();
    }
    this.current += (this.target - this.current) * 0.35;
    if (Math.abs(this.target - this.current) < 0.05) this.current = this.target;
    const want = Math.max(0, Math.min(this.count - 1, Math.round(this.current)));
    const idx = this.nearestDecoded(want);
    if (idx < 0 || idx === this.drawn) return;
    this.draw(this.bitmaps.get(idx)!);
    this.drawn = idx;
    if (!this.revealed) {
      this.revealed = true;
      this.canvas.style.opacity = '1';
    }
  }

  private draw(bmp: ImageBitmap) {
    if (bmp.width !== this.fw || bmp.height !== this.fh) {
      this.fw = bmp.width;
      this.fh = bmp.height;
      this.resize();
    }
    if (this.glState && !this.glState.lost) {
      const { gl, tex, uTexSize, uOutSize } = this.glState;
      gl.viewport(0, 0, this.w, this.h);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
      gl.uniform2f(uTexSize, bmp.width, bmp.height);
      gl.uniform2f(uOutSize, this.w, this.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return;
    }
    if (this.ctx) {
      const s = Math.max(this.w / bmp.width, this.h / bmp.height);
      const dw = bmp.width * s, dh = bmp.height * s;
      this.ctx.drawImage(bmp, (this.w - dw) / 2, (this.h - dh) / 2, dw, dh);
    }
  }
}
