// Tiny pixel canvas used to author all sprites. No anti-aliasing anywhere:
// every operation sets whole pixels from the palette.

import { encodePng } from './png.mjs';
import { hexToRgba } from './palette.mjs';

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

/** Ordered dither threshold in 0..1 for a pixel. */
export function bayer(x, y) {
  return (BAYER4[y & 3][x & 3] + 0.5) / 16;
}

export class Bitmap {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 4);
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x, y) {
    if (!this.inside(x, y)) return null;
    const i = (y * this.width + x) * 4;
    return this.data.subarray(i, i + 4);
  }

  isSet(x, y) {
    const p = this.get(x, y);
    return p !== null && p[3] > 0;
  }

  /** `color` is a hex string or null (clears the pixel). */
  set(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.inside(x, y)) return;
    const i = (y * this.width + x) * 4;
    if (color === null) {
      this.data.fill(0, i, i + 4);
      return;
    }
    const [r, g, b, a] = hexToRgba(color);
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = a;
  }

  /** Recolours only already painted pixels (useful for shading inside a shape). */
  paint(x, y, color) {
    if (this.isSet(Math.round(x), Math.round(y))) this.set(x, y, color);
  }

  rect(x, y, w, h, color) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
  }

  /** Filled ellipse with pixel-centre sampling. */
  ellipse(cx, cy, rx, ry, color, fn = this.set) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) fn.call(this, x, y, color);
      }
    }
  }

  circle(cx, cy, r, color) {
    this.ellipse(cx, cy, r, r, color);
  }

  /** Bresenham line. */
  line(x0, y0, x1, y1, color) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /** Filled polygon (even-odd, pixel centres). */
  polygon(points, color) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const py = y + 0.5;
      const xs = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xa, ya] = points[i];
        const [xb, yb] = points[j];
        if (ya > py !== yb > py) xs.push(xa + ((py - ya) * (xb - xa)) / (yb - ya));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++)
          this.set(x, y, color);
      }
    }
  }

  /**
   * Draws an ASCII sprite. `key` maps characters to palette colours; '.' and
   * ' ' are transparent.
   */
  ascii(rows, x, y, key, { flipX = false } = {}) {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch === '.' || ch === ' ') return;
        const color = key[ch];
        if (color === undefined) throw new Error(`Unknown sprite character "${ch}"`);
        const px = flipX ? x + row.length - 1 - i : x + i;
        this.set(px, y + j, color);
      });
    });
  }

  /** Copies painted pixels of `src` onto this bitmap. */
  blit(src, dx, dy) {
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const p = src.get(x, y);
        if (p[3] === 0) continue;
        const tx = dx + x;
        const ty = dy + y;
        if (!this.inside(tx, ty)) continue;
        const i = (ty * this.width + tx) * 4;
        this.data.set(p, i);
      }
    }
  }

  /** Adds a 1px outline (4-neighbour) around painted pixels. */
  outline(color, { diagonal = false } = {}) {
    const marks = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.isSet(x, y)) continue;
        const n =
          this.isSet(x - 1, y) ||
          this.isSet(x + 1, y) ||
          this.isSet(x, y - 1) ||
          this.isSet(x, y + 1) ||
          (diagonal &&
            (this.isSet(x - 1, y - 1) ||
              this.isSet(x + 1, y - 1) ||
              this.isSet(x - 1, y + 1) ||
              this.isSet(x + 1, y + 1)));
        if (n) marks.push([x, y]);
      }
    }
    for (const [x, y] of marks) this.set(x, y, color);
    return this;
  }

  /** Returns a copy whose rows are shifted horizontally by `shift(y)` pixels. */
  sheared(shift) {
    const out = new Bitmap(this.width, this.height);
    for (let y = 0; y < this.height; y++) {
      const s = Math.round(shift(y));
      for (let x = 0; x < this.width; x++) {
        const p = this.get(x, y);
        if (p[3] === 0) continue;
        const tx = x + s;
        if (tx < 0 || tx >= this.width) continue;
        out.data.set(p, (y * this.width + tx) * 4);
      }
    }
    return out;
  }

  clearBelow(y0) {
    for (let y = Math.max(0, y0); y < this.height; y++) {
      this.data.fill(0, y * this.width * 4, (y + 1) * this.width * 4);
    }
  }

  toPng() {
    return encodePng(this.width, this.height, this.data);
  }
}

/** Lays bitmaps out left to right in one sprite sheet. */
export function sheet(frames) {
  const w = frames[0].width;
  const h = frames[0].height;
  const out = new Bitmap(w * frames.length, h);
  frames.forEach((f, i) => out.blit(f, i * w, 0));
  return out;
}

/** Deterministic PRNG. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Scales a bitmap up by an integer factor (for previews). */
export function upscale(src, k) {
  const out = new Bitmap(src.width * k, src.height * k);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      out.data.set(src.get(Math.floor(x / k), Math.floor(y / k)), (y * out.width + x) * 4);
    }
  }
  return out;
}
