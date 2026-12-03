import { COLORS } from '../engine/colors';
import { distanceToPolygonEdge, pointInPolygon } from '../engine/geometry';
import { createCanvas, ditherRamp, hash2, packColor } from '../engine/pixels';
import { createRandom, randomBetween } from '../engine/random';
import { LAKE, LAKE_BOUNDS, SUN } from './layout';

/** The water animates in steps, like an old console's colour cycling. */
const TICK_RATE = 8;

interface Ripple {
  x: number;
  y: number;
  age: number;
  life: number;
}

const random = createRandom(1337);

/** Animated lake surface: waves, sun glitter, ripples and shoreline foam. */
export class Water {
  private readonly x0: number;
  private readonly y0: number;
  private readonly width: number;
  private readonly height: number;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly buf: Uint32Array;
  /** Base colour of each lake pixel, 0 outside the lake. */
  private readonly base: Uint32Array;
  /** Distance to the shore for each lake pixel. */
  private readonly shore: Float32Array;
  private readonly ripples: Ripple[] = [];
  private nextRipple = 1.5;
  private tick = -1;

  private readonly light = packColor(COLORS.waterLight);
  private readonly foam = packColor(COLORS.foam);
  private readonly shallow = packColor(COLORS.water[0]);

  constructor() {
    this.x0 = Math.floor(LAKE_BOUNDS.minX);
    this.y0 = Math.floor(LAKE_BOUNDS.minY);
    this.width = Math.ceil(LAKE_BOUNDS.maxX) - this.x0 + 1;
    this.height = Math.ceil(LAKE_BOUNDS.maxY) - this.y0 + 1;
    ({ canvas: this.canvas, ctx: this.ctx } = createCanvas(this.width, this.height));
    this.image = this.ctx.createImageData(this.width, this.height);
    this.buf = new Uint32Array(this.image.data.buffer);
    this.base = new Uint32Array(this.width * this.height);
    this.shore = new Float32Array(this.width * this.height);
    this.precompute();
  }

  private precompute(): void {
    const ramp = COLORS.water.map((c) => packColor(c));
    const cx = (LAKE_BOUNDS.minX + LAKE_BOUNDS.maxX) / 2;
    const cy = (LAKE_BOUNDS.minY + LAKE_BOUNDS.maxY) / 2 + 6;
    const rx = (LAKE_BOUNDS.maxX - LAKE_BOUNDS.minX) / 2;
    const ry = (LAKE_BOUNDS.maxY - LAKE_BOUNDS.minY) / 2;
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const wx = this.x0 + x;
        const wy = this.y0 + y;
        const p = { x: wx + 0.5, y: wy + 0.5 };
        if (!pointInPolygon(p, LAKE)) continue;
        const i = y * this.width + x;
        const d = distanceToPolygonEdge(p, LAKE);
        this.shore[i] = d;
        // Lighter far water reflecting the sky, deeper towards the viewer and the middle.
        const vertical = (wy - LAKE_BOUNDS.minY) / (LAKE_BOUNDS.maxY - LAKE_BOUNDS.minY);
        const ex = (wx - cx) / rx;
        const ey = (wy - cy) / ry;
        const centre = Math.max(0, 1 - Math.sqrt(ex * ex + ey * ey));
        let t = 0.15 + vertical * 0.55 + centre * 0.35;
        if (d < 4) t = Math.min(t, 0.1 + d * 0.08);
        // Warm sun reflection column.
        if (Math.abs(wx - SUN.x) < 14 + vertical * 18) t -= 0.18;
        this.base[i] = ditherRamp(ramp, t, wx, wy);
      }
    }
  }

  update(dt: number, time: number): void {
    for (const r of this.ripples) r.age += dt;
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      if (this.ripples[i]!.age >= this.ripples[i]!.life) this.ripples.splice(i, 1);
    }
    this.nextRipple -= dt;
    if (this.nextRipple <= 0) {
      for (let k = 0; k < 50; k++) {
        const x = randomBetween(random, LAKE_BOUNDS.minX, LAKE_BOUNDS.maxX);
        const y = randomBetween(random, LAKE_BOUNDS.minY, LAKE_BOUNDS.maxY);
        const p = { x, y };
        if (pointInPolygon(p, LAKE) && distanceToPolygonEdge(p, LAKE) > 14) {
          this.ripples.push({ x, y, age: 0, life: randomBetween(random, 1.6, 2.4) });
          break;
        }
      }
      this.nextRipple = randomBetween(random, 1.2, 3.5);
    }

    const tick = Math.floor(time * TICK_RATE);
    if (tick !== this.tick) {
      this.tick = tick;
      this.paint(tick);
    }
  }

  private paint(tick: number): void {
    const { buf, base, shore, width, height } = this;
    buf.set(base);

    for (let y = 0; y < height; y++) {
      const wy = this.y0 + y;
      // Wave glints: short streaks on every fifth row, drifting in alternate directions.
      const waveRow = wy % 5 === 0;
      const dir = Math.floor(wy / 5) & 1 ? 1 : -1;
      const period = 31 + ((wy * 7) % 13);
      const offset = Math.floor(hash2(0, wy, 3) * period);
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (base[i] === 0) continue;
        const wx = this.x0 + x;
        const d = shore[i]!;
        if (d < 1.2) {
          // Foam lapping at the shore.
          buf[i] = (wx + wy + tick) % 6 < 3 ? this.foam : this.shallow;
          continue;
        }
        if (waveRow && d > 3) {
          const phase = (wx + dir * Math.floor(tick / 2) + offset) % period;
          if (phase === 0 || phase === 1) {
            buf[i] = this.light;
            continue;
          }
        }
        // Sun glitter.
        if (Math.abs(wx - SUN.x) < 16 + (wy - this.y0) * 0.5 && hash2(wx, wy, tick >> 1) < 0.02) {
          buf[i] = this.foam;
        }
      }
    }

    for (const r of this.ripples) this.paintRipple(r);
    this.ctx.putImageData(this.image, 0, 0);
  }

  private paintRipple(r: Ripple): void {
    const t = r.age / r.life;
    const radius = 1 + t * 11;
    const steps = Math.ceil(radius * 6);
    for (let k = 0; k < steps; k++) {
      // Fade out by dropping pixels as the ring grows.
      if (t > 0.55 && k % 2 === 1) continue;
      const a = (k / steps) * Math.PI * 2;
      const x = Math.round(r.x + Math.cos(a) * radius) - this.x0;
      const y = Math.round(r.y + Math.sin(a) * radius * 0.35) - this.y0;
      if (x < 0 || y < 0 || x >= this.width || y >= this.height) continue;
      const i = y * this.width + x;
      if (this.base[i] !== 0 && this.shore[i]! > 1.5) this.buf[i] = this.light;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.drawImage(this.canvas, this.x0, this.y0);
  }
}
