import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';

/** Stencil capitals as strokes in a cell 6 wide and 10 tall. */
const GLYPHS: Record<string, string> = {
  A: 'M1 10V3.6A2.6 2.6 0 0 1 2.5 1.2M3.5 1.2A2.6 2.6 0 0 1 5 3.6V10M1.9 6.4H4.1', B: 'M1 0V10M2.2 1H3.2A1.9 1.9 0 0 1 3.2 4.9H2.2M2.2 4.9H3A2.05 2.05 0 0 1 3 9H2.2',
  C: 'M5 3.4V3A2 2 0 0 0 3.5 1M2.5 1A2 2 0 0 0 1 3V7A2 2 0 0 0 2.5 9M3.5 9A2 2 0 0 0 5 7V6.6', D: 'M1 0V10M2.2 1H2.6A2.4 2.4 0 0 1 5 3.4V6.6A2.4 2.4 0 0 1 2.6 9H2.2',
  E: 'M1 0V10M2.2 1H5.4M2.2 5H4.6M2.2 9H5.4', F: 'M1 0V10M2.2 1H5.4M2.2 5H4.6', G: 'M5 3.2V3A2 2 0 0 0 3.5 1M2.5 1A2 2 0 0 0 1 3V7A2 2 0 0 0 2.5 9M3.5 9A2 2 0 0 0 5 7V5.4H3.3',
  H: 'M1 0V10M5 0V10M2.2 5H3.8', I: 'M3 0V10', J: 'M5 0V7A2 2 0 0 1 3.5 9M2.5 9A2 2 0 0 1 1 7V6.4', K: 'M1 0V10M5.2 0L2.6 4.8M2.6 5.2L5.2 10', L: 'M1 0V10M2.2 9H5.4',
  M: 'M.8 10V0M5.2 10V0M1.9 1.6L3 5.4L4.1 1.6', N: 'M1 10V0M5 10V0M2.1 1.4L3.9 8.6', O: 'M2.5 1A2 2 0 0 0 1 3V7A2 2 0 0 0 2.5 9M3.5 1A2 2 0 0 1 5 3V7A2 2 0 0 1 3.5 9',
  P: 'M1 0V10M2.2 1H3A2.1 2.1 0 0 1 3 5.4H2.2', Q: 'M2.5 1A2 2 0 0 0 1 3V7A2 2 0 0 0 2.5 9M3.5 1A2 2 0 0 1 5 3V7A2 2 0 0 1 3.5 9M3.4 6.8L5.6 10',
  R: 'M1 0V10M2.2 1H3A2.1 2.1 0 0 1 3 5.2H2.2M3.4 6L5 10', S: 'M5 3A2 2 0 0 0 3.5 1M2.5 1A2 2 0 0 0 1 3C1 5 5 5 5 7A2 2 0 0 1 3.5 9M2.5 9A2 2 0 0 1 1 7',
  T: 'M.4 1H5.6M3 2.2V10', U: 'M1 0V7A2 2 0 0 0 2.5 9M5 0V7A2 2 0 0 1 3.5 9', V: 'M.7 0L2.5 9.6M5.3 0L3.5 9.6', W: 'M.6 0L1.7 9.4M5.4 0L4.3 9.4M3 2.4V8',
  X: 'M.8 0L2.7 4.4M5.2 0L3.3 4.4M2.7 5.6L.8 10M3.3 5.6L5.2 10', Y: 'M.8 0L2.7 4.6M5.2 0L3.3 4.6M3 5.8V10', Z: 'M.6 1H5.4M4.9 2.2L1.1 7.8M.6 9H5.4',
  0: 'M2.5 1A2 2 0 0 0 1 3V7A2 2 0 0 0 2.5 9M3.5 1A2 2 0 0 1 5 3V7A2 2 0 0 1 3.5 9', 1: 'M3.4 0V10M2.2 1L1 2.4', 2: 'M1 3A2 2 0 0 1 2.5 1M3.5 1A2 2 0 0 1 5 3C5 4.6 2.6 5.8 1.2 7.8M.6 9H5.4',
  3: 'M1 3A2 2 0 0 1 2.5 1M3.5 1A1.95 1.95 0 0 1 3.5 4.9H2.4M3.7 5.1A1.95 1.95 0 0 1 3.5 9M2.5 9A2 2 0 0 1 1 7', 4: 'M3.4 0L1 6.8H3.2M4.2 3.4V10M5 6.8H5.8',
  5: 'M5.2 1H1.2V4.4M1.2 5.2C2.6 4 5 4.6 5 6.8A2.1 2.1 0 0 1 3.5 9M2.5 9A2 2 0 0 1 1 7.4', 6: 'M4.6 1A4.6 4.6 0 0 0 1 5.4V6.8A2 2 0 0 0 2.5 9M2 5.2C3.6 4 5 5 5 6.8A2 2 0 0 1 3.5 9',
  7: 'M.6 1H5.4M4.9 2.2L2.4 10', 8: 'M2.6 1A1.9 1.9 0 0 0 2.6 4.8M3.4 1A1.9 1.9 0 0 1 3.4 4.8M2.6 5A2 2 0 0 0 2.6 9M3.4 5A2 2 0 0 1 3.4 9',
  9: 'M1.4 9A4.6 4.6 0 0 0 5 4.6V3.2A2 2 0 0 0 3.5 1M4 4.8C2.4 6 1 5 1 3.2A2 2 0 0 1 2.5 1', '-': 'M1.4 5H4.6',
};

/** Writes `text` centred on x, `height` tall, its middle at y. */
export function letter(c: CanvasRenderingContext2D, text: string, x: number, y: number, height: number, weight = 2): void {
  const unit = height / 10, step = 7.4;
  c.save();
  c.translate(x - ((text.length * step - 1.4) / 2) * unit, y - height / 2);
  c.scale(unit, unit);
  c.lineWidth = weight; c.lineCap = 'butt'; c.lineJoin = 'miter';
  for (const char of text) { const path = GLYPHS[char]; if (path) c.stroke(new Path2D(path)); c.translate(step, 0); }
  c.restore();
}

/** The mark's sheet is this many times wider than tall. */
export const MARK_SHAPE = 3.8;

export interface MarkSheet { texture: CanvasTexture; write(mark: string): void }

export function createMark(): MarkSheet {
  const canvas = document.createElement('canvas'), texture = new CanvasTexture(canvas);
  canvas.height = 256; canvas.width = 256 * MARK_SHAPE;
  texture.minFilter = LinearMipmapLinearFilter; texture.magFilter = LinearFilter; texture.anisotropy = 8;
  const c = canvas.getContext('2d')!;
  return {
    texture,
    write(mark) {
      c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height);
      c.strokeStyle = '#fff'; letter(c, mark, canvas.width / 2, canvas.height / 2, canvas.height * 0.94);
      texture.needsUpdate = true;
    },
  };
}
