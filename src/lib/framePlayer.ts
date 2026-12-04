// Image-sequence player on <canvas>.
// Two caches so scrubbing never waits on the network or a slow decode:
//  1. blobs   — every frame's compressed bytes, fetched progressively (skeleton first, then
//               nearest the playhead), kept for the whole session (cheap: ~50 KB each).
//  2. bitmaps — decoded ImageBitmaps in a bounded window around the playhead, decoded ahead
//               in the scroll direction and evicted by distance (each costs ~3.7 MB of memory).
export interface FramePlayerOpts {
  count: number;
  url: (i: number) => string; // i is 1-based
  maxBitmaps?: number;
  skeletonStep?: number;
  /** Parallel downloads. Each frame is latency-bound (~0.4 s to first byte on a CDN), so over
   *  HTTP/2 throughput scales with this number: 6 ≈ 12 frames/s, 24 ≈ 24, 48 ≈ 53 on Netlify. */
  parallel?: number;
}

export class FramePlayer {
  count: number;
  target = 0;
  current = 0;
  loadedCount = 0;
  onProgress?: (loaded: number) => void;

  private ctx: CanvasRenderingContext2D;
  private blobs: (Blob | undefined)[];
  private fetching = new Set<number>();
  private fetchQueue: number[] = [];
  private fetchActive = 0;
  private bitmaps = new Map<number, ImageBitmap>();
  private decoding = new Set<number>();
  private decodeActive = 0;
  private drawn = -1;
  private dir = 1;
  private lastTarget = 0;
  private w = 0;
  private h = 0;
  private fw = 0; // frame size, learned from the first decoded frame
  private fh = 0;
  private maxBitmaps: number;
  private parallel: number;
  private gen = 0; // bumped by setSource so stale fetches/decodes are dropped
  private first = 60;

  constructor(private canvas: HTMLCanvasElement, private opts: FramePlayerOpts) {
    this.count = opts.count;
    this.blobs = new Array(this.count);
    this.maxBitmaps = opts.maxBitmaps ?? 90;
    this.parallel = opts.parallel ?? 32;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingQuality = 'medium';
    this.resize();
    let t = 0;
    addEventListener('resize', () => { clearTimeout(t); t = window.setTimeout(() => this.resize(), 120); });
  }

  /** Size the backing store to the frame's own pixels, never more. A 720p frame stretched
   *  onto a 2400 px canvas with 2D smoothing cost 30–70 ms per draw on a 125–150 % laptop
   *  screen (visible stutter); drawn 1:1 it costs ~0.3 ms and CSS scales the canvas on the GPU.
   *  The film has no more detail than its own pixels, so nothing is lost. */
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    let k = dpr; // backing pixels per CSS pixel
    if (this.fw && r.width && r.height) k = Math.min(dpr, 1 / Math.max(r.width / this.fw, r.height / this.fh));
    this.w = this.canvas.width = Math.max(1, Math.round(r.width * k));
    this.h = this.canvas.height = Math.max(1, Math.round(r.height * k));
    this.ctx.imageSmoothingQuality = 'medium'; // resizing resets context state
    this.drawn = -1;
  }

  /** Fetch the first `first` frames (resolves when they are in) and queue coarse-to-fine passes
   *  over the whole film (every 24th, then 6th, then 2nd frame), so a fast scroll anywhere always
   *  finds a frame close by. Frames near the playhead jump this queue (see pumpFetch). */
  start(first = 60): Promise<void> {
    this.first = first;
    const head: number[] = [];
    for (let i = 0; i < Math.min(first, this.count); i++) head.push(i);
    const passes: number[] = [];
    for (const step of [this.opts.skeletonStep ?? 24, 6, 2]) for (let i = first; i < this.count; i += step) passes.push(i);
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
    this.loadedCount = 0;
    this.current = this.target = this.lastTarget = rel * (count - 1);
    this.drawn = -1;
    this.start(this.first);
  }

  /* ---------- network ---------- */
  private pumpFetch() {
    while (this.fetchActive < this.parallel) {
      // 1) whatever is just ahead of the playhead, 2) the coarse-to-fine passes, 3) anything left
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
      .catch(() => {})
      .finally(() => {
        if (gen !== this.gen) return;
        this.fetching.delete(i);
        this.fetchActive--;
        this.pumpFetch();
      });
  }

  /** Missing frame within ~2.5 s of film ahead (or 0.5 s behind) of the playhead. */
  private urgentMissingBlob(): number | undefined {
    if (this.loadedCount < 30) return undefined; // let the opening frames land first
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
        this.bitmaps.set(i, bmp); this.evict();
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
    // frames behind the scroll direction are cheaper to lose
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
      if (this.bitmaps.has(i - d * this.dir)) return i - d * this.dir; // prefer where we came from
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
    // light smoothing on top of Lenis; snap when close so it settles exactly
    this.current += (this.target - this.current) * 0.35;
    if (Math.abs(this.target - this.current) < 0.05) this.current = this.target;
    const want = Math.max(0, Math.min(this.count - 1, Math.round(this.current)));
    const idx = this.nearestDecoded(want);
    if (idx < 0 || idx === this.drawn) return;
    this.draw(this.bitmaps.get(idx)!);
    this.drawn = idx;
  }

  private draw(bmp: ImageBitmap) {
    if (bmp.width !== this.fw || bmp.height !== this.fh) { this.fw = bmp.width; this.fh = bmp.height; this.resize(); }
    const s = Math.max(this.w / bmp.width, this.h / bmp.height);
    const dw = bmp.width * s, dh = bmp.height * s;
    this.ctx.drawImage(bmp, (this.w - dw) / 2, (this.h - dh) / 2, dw, dh);
  }
}
