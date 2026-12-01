import { PROPS as PROP_INFO } from '../generated/assets';
import { CLOUDS, HORIZON_Y, SUN, WORLD_WIDTH, type CloudPlacement } from './layout';
import type { PropImages } from './types';

export function drawSky(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  g.addColorStop(0, '#4fa9e6');
  g.addColorStop(0.55, '#8fd0f4');
  g.addColorStop(1, '#e6f6fb');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_WIDTH, HORIZON_Y + 60);
}

const RAY_COUNT = 14;

export function drawSun(ctx: CanvasRenderingContext2D, time: number): void {
  const { x, y, radius } = SUN;

  const glow = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 4.2);
  glow.addColorStop(0, 'rgba(255, 244, 190, 0.75)');
  glow.addColorStop(0.35, 'rgba(255, 240, 180, 0.25)');
  glow.addColorStop(1, 'rgba(255, 240, 180, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Soft cartoon rays slowly turning and breathing.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.05);
  const pulse = 1 + Math.sin(time * 1.2) * 0.04;
  ctx.fillStyle = 'rgba(255, 236, 150, 0.32)';
  for (let i = 0; i < RAY_COUNT; i++) {
    const a = (i / RAY_COUNT) * Math.PI * 2;
    const inner = radius * 1.18;
    const outer = radius * (i % 2 === 0 ? 2.05 : 1.7) * pulse;
    const half = 0.11;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - half) * inner, Math.sin(a - half) * inner);
    ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    ctx.lineTo(Math.cos(a + half) * inner, Math.sin(a + half) * inner);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const disc = ctx.createRadialGradient(
    x - radius * 0.3,
    y - radius * 0.3,
    radius * 0.1,
    x,
    y,
    radius,
  );
  disc.addColorStop(0, '#fff7c2');
  disc.addColorStop(0.6, '#ffe066');
  disc.addColorStop(1, '#ffc83d');
  ctx.fillStyle = disc;
  ctx.strokeStyle = '#f0a33a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(
    x - radius * 0.36,
    y - radius * 0.4,
    radius * 0.22,
    radius * 0.13,
    -0.6,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

interface CloudState extends CloudPlacement {
  phase: number;
}

/** Clouds drifting left to right, wrapping around the stage. */
export class Clouds {
  private readonly clouds: CloudState[];

  constructor(private readonly images: PropImages) {
    this.clouds = CLOUDS.map((c, i) => ({ ...c, phase: i * 1.7 }));
  }

  update(dt: number): void {
    for (const c of this.clouds) {
      const info = PROP_INFO[c.prop];
      c.x += c.speed * dt;
      const left = c.x - info.anchorX * c.scale;
      if (left > WORLD_WIDTH + 20) {
        c.x = -(info.width - info.anchorX) * c.scale - 20;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    for (const c of this.clouds) {
      const info = PROP_INFO[c.prop];
      const bob = Math.sin(time * 0.25 + c.phase) * 3;
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(
        this.images[c.prop],
        c.x - info.anchorX * c.scale,
        c.y + bob - info.anchorY * c.scale,
        info.width * c.scale,
        info.height * c.scale,
      );
    }
    ctx.globalAlpha = 1;
  }
}
