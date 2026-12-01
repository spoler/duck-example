import { distanceToPolygonEdge, pointInPolygon, tracePolygon } from '../engine/geometry';
import { createRandom, randomBetween } from '../engine/random';
import { LAKE, LAKE_BOUNDS, SUN, depthScale } from './layout';

interface WaveMark {
  x: number;
  y: number;
  width: number;
  phase: number;
  speed: number;
}

interface Sparkle {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  life: number;
}

interface Streak {
  x: number;
  y: number;
  length: number;
  speed: number;
}

const random = createRandom(1337);

/** Picks a random point inside the lake, at least `margin` away from the shore. */
function randomLakePoint(margin: number, xRange?: [number, number]): { x: number; y: number } {
  const { minX, minY, maxX, maxY } = LAKE_BOUNDS;
  for (let i = 0; i < 500; i++) {
    const x = xRange
      ? randomBetween(random, xRange[0], xRange[1])
      : randomBetween(random, minX, maxX);
    const y = randomBetween(random, minY, maxY);
    const p = { x, y };
    if (pointInPolygon(p, LAKE) && distanceToPolygonEdge(p, LAKE) >= margin) return p;
  }
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

/** Animated lake surface: waves, sun glitter, ripples and shoreline foam. */
export class Water {
  private readonly waves: WaveMark[] = [];
  private readonly sparkles: Sparkle[] = [];
  private readonly streaks: Streak[] = [];
  private readonly ripples: Ripple[] = [];
  private nextRipple = 1.5;

  constructor() {
    for (let i = 0; i < 38; i++) {
      const p = randomLakePoint(26);
      this.waves.push({
        ...p,
        width: randomBetween(random, 9, 18),
        phase: random() * Math.PI * 2,
        speed: randomBetween(random, 0.5, 1.1),
      });
    }
    // Glitter is concentrated in the sun's reflection column.
    for (let i = 0; i < 46; i++) {
      const inColumn = i < 32;
      const p = randomLakePoint(20, inColumn ? [SUN.x - 110, SUN.x + 110] : undefined);
      this.sparkles.push({
        ...p,
        size: randomBetween(random, 3, 7),
        phase: random() * Math.PI * 2,
        speed: randomBetween(random, 1.4, 3.2),
      });
    }
    for (let i = 0; i < 7; i++) {
      const p = randomLakePoint(30);
      this.streaks.push({
        ...p,
        length: randomBetween(random, 80, 220),
        speed: randomBetween(random, 4, 10),
      });
    }
  }

  update(dt: number): void {
    const { minX, maxX } = LAKE_BOUNDS;
    for (const s of this.streaks) {
      s.x += s.speed * dt;
      if (s.x - s.length > maxX) s.x = minX - s.length;
    }

    for (const r of this.ripples) r.age += dt;
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      if (this.ripples[i]!.age >= this.ripples[i]!.life) this.ripples.splice(i, 1);
    }
    this.nextRipple -= dt;
    if (this.nextRipple <= 0) {
      const p = randomLakePoint(60);
      this.ripples.push({ ...p, age: 0, life: randomBetween(random, 2.2, 3.2) });
      this.nextRipple = randomBetween(random, 1.2, 3.5);
    }
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.save();
    ctx.beginPath();
    tracePolygon(ctx, LAKE);
    ctx.clip();

    this.drawStreaks(ctx);
    this.drawSunReflection(ctx, time);
    this.drawWaves(ctx, time);
    this.drawRipples(ctx);
    this.drawSparkles(ctx, time);
    this.drawFoam(ctx, time);

    ctx.restore();
  }

  private drawStreaks(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
    for (const s of this.streaks) {
      const d = depthScale(s.y);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.length * d * 0.5, 3.5 * d, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawSunReflection(ctx: CanvasRenderingContext2D, time: number): void {
    const { minY, maxY } = LAKE_BOUNDS;
    const g = ctx.createLinearGradient(0, minY, 0, maxY);
    g.addColorStop(0, 'rgba(255, 250, 210, 0.42)');
    g.addColorStop(1, 'rgba(255, 250, 210, 0.04)');
    ctx.fillStyle = g;
    const sway = Math.sin(time * 0.7) * 6;
    ctx.beginPath();
    ctx.moveTo(SUN.x - 46 + sway, minY);
    ctx.lineTo(SUN.x + 46 + sway, minY);
    ctx.lineTo(SUN.x + 120 - sway, maxY);
    ctx.lineTo(SUN.x - 120 - sway, maxY);
    ctx.closePath();
    ctx.fill();
  }

  private drawWaves(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.lineCap = 'round';
    for (const w of this.waves) {
      const d = depthScale(w.y);
      const alpha = 0.3 + 0.3 * Math.sin(time * w.speed + w.phase);
      if (alpha <= 0.02) continue;
      const x = w.x + Math.sin(time * 0.4 + w.phase) * 10;
      const half = w.width * d;
      const h = 4 * d;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2.6 * d;
      ctx.beginPath();
      ctx.moveTo(x - half, w.y);
      ctx.quadraticCurveTo(x - half / 2, w.y - h, x, w.y);
      ctx.quadraticCurveTo(x + half / 2, w.y - h, x + half, w.y);
      ctx.stroke();
    }
  }

  private drawRipples(ctx: CanvasRenderingContext2D): void {
    for (const r of this.ripples) {
      const t = r.age / r.life;
      const d = depthScale(r.y);
      for (let k = 0; k < 2; k++) {
        const tk = t - k * 0.18;
        if (tk <= 0) continue;
        const rx = (6 + tk * 48) * d;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.6 * (1 - t)).toFixed(3)})`;
        ctx.lineWidth = 2.2 * d;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, rx, rx * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private drawSparkles(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.fillStyle = '#ffffff';
    for (const s of this.sparkles) {
      const v = Math.sin(time * s.speed + s.phase);
      if (v <= 0) continue;
      const a = v * v * v;
      const size = s.size * depthScale(s.y) * (0.6 + 0.4 * a);
      ctx.globalAlpha = a * 0.95;
      // Four-point star.
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - size);
      ctx.quadraticCurveTo(s.x, s.y, s.x + size * 1.6, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + size);
      ctx.quadraticCurveTo(s.x, s.y, s.x - size * 1.6, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - size);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawFoam(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.beginPath();
    tracePolygon(ctx, LAKE);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 9 + Math.sin(time * 1.3) * 2;
    ctx.setLineDash([22, 30]);
    ctx.lineDashOffset = -time * 14;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 22;
    ctx.setLineDash([12, 40]);
    ctx.lineDashOffset = time * 9;
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
