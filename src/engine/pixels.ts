// Helpers for writing pixels straight into ImageData buffers.

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Ordered (Bayer 4x4) dither threshold in 0..1 for a pixel. */
export function bayer(x: number, y: number): number {
  return (BAYER4[((y & 3) << 2) | (x & 3)]! + 0.5) / 16;
}

/** Stable pseudo random value in 0..1 for integer coordinates. */
export function hash2(x: number, y: number, seed = 0): number {
  let h =
    Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Packs a #rrggbb colour into a Uint32 for a little-endian RGBA ImageData view. */
export function packColor(hex: string, alpha = 255): number {
  const v = parseInt(hex.slice(1), 16);
  const r = (v >> 16) & 255;
  const g = (v >> 8) & 255;
  const b = v & 255;
  return ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

/** Picks between a list of colours along t (0..1) with ordered dithering. */
export function ditherRamp(colors: readonly number[], t: number, x: number, y: number): number {
  const f = Math.min(0.9999, Math.max(0, t)) * (colors.length - 1);
  const i = Math.floor(f);
  const frac = f - i;
  return colors[frac > bayer(x, y) ? i + 1 : i]!;
}

export function createCanvas(
  width: number,
  height: number,
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not supported');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}
