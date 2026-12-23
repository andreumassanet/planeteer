/** The painted tiles of the chart, kept and asked for; the map and the round one share them. */
import type { PaperAsk, PaperTile } from './paper.worker.ts';

const KEPT = 420, FADE = 260;
export const DEEPEST = 11;
/** The world at a glance is always there to stand in for the rest. */
const FIRST = ['0/0/0', '1/0/0', '1/1/0', '1/0/1', '1/1/1'];
interface Sheet { image: ImageBitmap; born: number; used: number; whole: boolean }

export class Paper {
  private readonly sheets = new Map<string, Sheet>();
  private readonly worker = new Worker(new URL('./paper.worker.ts', import.meta.url), { type: 'module' });
  private want = new Set<string>();
  private asked = '';
  private frame = 0;
  /** Goes up with every tile that comes. */
  version = 0;
  private freshest = 0;

  constructor(base: string) {
    this.tell({ base });
    this.worker.onmessage = ({ data }: MessageEvent<PaperTile>) => {
      const old = this.sheets.get(data.key);
      old?.image.close();
      this.freshest = performance.now();
      this.sheets.set(data.key, { image: data.image, whole: data.whole, born: old ? old.born : this.freshest, used: this.frame });
      this.version++;
    };
  }
  private tell(ask: PaperAsk): void { this.worker.postMessage(ask); }
  /** Still drying: the picture goes on changing though the view does not. */
  get wet(): boolean { return performance.now() - this.freshest < FADE; }

  /** Lays the chart: `x`, `y` is the top left corner in shares of the world, `size` the world's width in pixels. */
  draw(context: CanvasRenderingContext2D, x: number, y: number, size: number, width: number, height: number, deepest = DEEPEST): void {
    const now = performance.now(), z = Math.min(Math.max(Math.ceil(Math.log2(size / 256) - 0.4), 0), deepest), n = 2 ** z;
    this.frame++;
    const middle = [(x + width / size / 2) * n, (y + height / size / 2) * n], list: [number, number, number][] = [];
    for (let j = Math.max(Math.floor(y * n), 0); j < Math.min((y + height / size) * n, n); j++) for (let i = Math.floor(x * n); i < (x + width / size) * n; i++) list.push([i, j, Math.hypot(i + 0.5 - middle[0]!, j + 0.5 - middle[1]!)]);
    list.sort((a, b) => a[2] - b[2]);
    for (const [i, j] of list) {
      const u = ((i % n) + n) % n, key = `${z}/${u}/${j}`, sheet = this.sheets.get(key);
      this.want.add(key);
      const x0 = Math.round((i / n - x) * size), y0 = Math.round((j / n - y) * size), x1 = Math.round(((i + 1) / n - x) * size), y1 = Math.round(((j + 1) / n - y) * size), age = sheet ? (now - sheet.born) / FADE : 0;
      if (age < 1) this.under(context, z, u, j, x0, y0, x1 - x0, y1 - y0);
      if (!sheet) continue;
      sheet.used = this.frame;
      if (age < 1) context.globalAlpha = Math.max(age, 0.02);
      context.drawImage(sheet.image, x0, y0, x1 - x0, y1 - y0);
      context.globalAlpha = 1;
    }
  }

  /** A coarser sheet enlarged, for where the right one is not painted yet. */
  private under(context: CanvasRenderingContext2D, z: number, x: number, y: number, px: number, py: number, w: number, h: number): void {
    for (let up = 1; up <= z; up++) {
      const n = 2 ** up, sheet = this.sheets.get(`${z - up}/${x >> up}/${y >> up}`);
      if (!sheet) continue;
      sheet.used = this.frame;
      const s = 256 / n;
      context.drawImage(sheet.image, (x % n) * s, (y % n) * s, s, s, px, py, w, h);
      return;
    }
  }

  /** Once a frame, after whatever has been drawn: asks for what was missing. */
  settle(): void {
    if (!this.want.size) return;
    const keys = [...this.want, ...FIRST].filter(key => !this.sheets.get(key)?.whole), said = keys.join();
    this.want = new Set();
    if (said !== this.asked) { this.asked = said; this.tell({ want: keys }); }
    if (this.sheets.size <= KEPT) return;
    for (const [key, sheet] of [...this.sheets].sort((a, b) => a[1].used - b[1].used).slice(0, this.sheets.size - KEPT)) if (sheet.used < this.frame - 2) { sheet.image.close(); this.sheets.delete(key); }
  }
}
