// Image-sequence player on <canvas>: progressive loading, bounded bitmap cache,
// lerped playhead so scrubbing feels like a fluid head, never jumpy.
export interface FramePlayerOpts {
  count: number;
  url: (i: number) => string; // i is 1-based
  maxCache?: number;
  skeletonStep?: number;
}

export class FramePlayer {
  readonly count: number;
  target = 0;
  current = 0;
  private ctx: CanvasRenderingContext2D;
  private cache = new Map<number, ImageBitmap>();
  private pending = new Set<number>();
  private pinned = new Set<number>();
  private queue: number[] = [];
  private active = 0;
  private drawn = -1;
  private w = 0;
  private h = 0;
  onProgress?: (loaded: number) => void;
  loadedCount = 0;

  constructor(private canvas: HTMLCanvasElement, private opts: FramePlayerOpts) {
    this.count = opts.count;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.w = this.canvas.width = Math.round(r.width * dpr);
    this.h = this.canvas.height = Math.round(r.height * dpr);
    this.drawn = -1;
  }

  /** Load first `first` frames + a sparse skeleton; resolve once the first batch is in. */
  start(first = 60): Promise<void> {
    const step = this.opts.skeletonStep ?? 24;
    const firstSet: number[] = [];
    for (let i = 0; i < Math.min(first, this.count); i++) firstSet.push(i);
    const skel: number[] = [];
    for (let i = 0; i < this.count; i += step) skel.push(i);
    skel.push(this.count - 1);
    skel.forEach((i) => this.pinned.add(i));
    const firstPromise = Promise.all(firstSet.map((i) => this.load(i)));
    // skeleton next, then the gaps near the playhead
    this.queue.push(...skel.filter((i) => i >= first));
    this.pump();
    return firstPromise.then(() => undefined);
  }

  private load(i: number): Promise<void> {
    if (this.cache.has(i) || this.pending.has(i)) return Promise.resolve();
    this.pending.add(i);
    this.active++;
    return fetch(this.opts.url(i + 1))
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b))
      .then((bmp) => {
        this.cache.set(i, bmp);
        this.loadedCount++;
        this.onProgress?.(this.loadedCount);
        this.evict();
      })
      .catch(() => {})
      .finally(() => {
        this.pending.delete(i);
        this.active--;
        this.pump();
      });
  }

  private pump() {
    while (this.active < 6) {
      let next = this.queue.shift();
      if (next === undefined) next = this.nearestMissing();
      if (next === undefined) return;
      this.load(next);
    }
  }

  private nearestMissing(): number | undefined {
    const c = Math.round(this.target);
    for (let d = 0; d < 140; d++) {
      for (const i of [c + d, c - d]) {
        if (i >= 0 && i < this.count && !this.cache.has(i) && !this.pending.has(i)) return i;
      }
    }
    return undefined;
  }

  private evict() {
    const max = this.opts.maxCache ?? 250;
    if (this.cache.size <= max + this.pinned.size) return;
    const c = this.current;
    const keys = [...this.cache.keys()].filter((k) => !this.pinned.has(k)).sort((a, b) => Math.abs(b - c) - Math.abs(a - c));
    while (this.cache.size > max + this.pinned.size && keys.length) {
      const k = keys.shift()!;
      this.cache.get(k)?.close();
      this.cache.delete(k);
    }
  }

  private nearestLoaded(i: number): number {
    if (this.cache.has(i)) return i;
    for (let d = 1; d < this.count; d++) {
      if (this.cache.has(i - d)) return i - d;
      if (this.cache.has(i + d)) return i + d;
    }
    return -1;
  }

  /** Call every tick. */
  tick() {
    this.current += (this.target - this.current) * 0.18;
    if (Math.abs(this.target - this.current) < 0.01) this.current = this.target;
    const want = Math.max(0, Math.min(this.count - 1, Math.round(this.current)));
    const idx = this.nearestLoaded(want);
    if (idx < 0 || idx === this.drawn) return;
    this.draw(this.cache.get(idx)!);
    this.drawn = idx;
    if (!this.cache.has(want)) this.pump();
  }

  private draw(bmp: ImageBitmap) {
    const s = Math.max(this.w / bmp.width, this.h / bmp.height);
    const dw = bmp.width * s, dh = bmp.height * s;
    this.ctx.drawImage(bmp, (this.w - dw) / 2, (this.h - dh) / 2, dw, dh);
  }
}
