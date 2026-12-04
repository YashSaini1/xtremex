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
}

export class FramePlayer {
  readonly count: number;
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
  private maxBitmaps: number;

  constructor(private canvas: HTMLCanvasElement, private opts: FramePlayerOpts) {
    this.count = opts.count;
    this.blobs = new Array(this.count);
    this.maxBitmaps = opts.maxBitmaps ?? 90;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingQuality = 'high';
    this.resize();
    let t = 0;
    addEventListener('resize', () => { clearTimeout(t); t = window.setTimeout(() => this.resize(), 120); });
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.w = this.canvas.width = Math.round(r.width * dpr);
    this.h = this.canvas.height = Math.round(r.height * dpr);
    this.drawn = -1;
  }

  /** Fetch the first `first` frames (resolves when they are decoded) plus a sparse skeleton. */
  start(first = 60): Promise<void> {
    const step = this.opts.skeletonStep ?? 24;
    const head: number[] = [];
    for (let i = 0; i < Math.min(first, this.count); i++) head.push(i);
    const skel: number[] = [];
    for (let i = first; i < this.count; i += step) skel.push(i);
    this.fetchQueue.push(...head, ...skel);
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

  /* ---------- network ---------- */
  private pumpFetch() {
    while (this.fetchActive < 6) {
      let i = this.fetchQueue.shift();
      while (i !== undefined && (this.blobs[i] || this.fetching.has(i))) i = this.fetchQueue.shift();
      if (i === undefined) i = this.nextMissingBlob();
      if (i === undefined) return;
      this.fetchOne(i);
    }
  }

  private fetchOne(i: number) {
    this.fetching.add(i);
    this.fetchActive++;
    fetch(this.opts.url(i + 1))
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => {
        this.blobs[i] = b;
        this.loadedCount++;
        this.onProgress?.(this.loadedCount);
        this.pumpDecode();
      })
      .catch(() => {})
      .finally(() => {
        this.fetching.delete(i);
        this.fetchActive--;
        this.pumpFetch();
      });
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
    this.decoding.add(i);
    this.decodeActive++;
    createImageBitmap(this.blobs[i]!)
      .then((bmp) => { this.bitmaps.set(i, bmp); this.evict(); })
      .catch(() => {})
      .finally(() => {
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
    const s = Math.max(this.w / bmp.width, this.h / bmp.height);
    const dw = bmp.width * s, dh = bmp.height * s;
    this.ctx.drawImage(bmp, (this.w - dw) / 2, (this.h - dh) / 2, dw, dh);
  }
}
