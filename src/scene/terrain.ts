import { pointInPolygon, sampleClosedSpline, tracePolygon, type Vec2 } from '../engine/geometry';
import { createRandom, randomBetween } from '../engine/random';
import { PROPS as PROP_INFO } from '../generated/assets';
import {
  FOOTPATH,
  HORIZON_Y,
  LAKE,
  LAKE_BOUNDS,
  SHORE_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  depthScale,
  groundTopY,
} from './layout';
import type { PropImages } from './types';

const OUTLINE = '#2d2a32';

/**
 * Everything that never moves (hills, meadow, footpath, shore and the lake
 * bed) is painted once into an offscreen canvas at the current resolution.
 */
export function buildTerrainLayer(images: PropImages, scale: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(WORLD_WIDTH * scale);
  canvas.height = Math.round(WORLD_HEIGHT * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not supported');
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';

  drawHills(ctx, images);
  drawMeadow(ctx);
  drawFootpath(ctx);
  drawShore(ctx);
  drawLakeBed(ctx);
  return canvas;
}

function drawHills(ctx: CanvasRenderingContext2D, images: PropImages): void {
  const far = PROP_INFO['hills-far'];
  ctx.drawImage(images['hills-far'], 0, HORIZON_Y + 30 - far.height, far.width, far.height);
  const near = PROP_INFO['hills-near'];
  ctx.drawImage(images['hills-near'], 0, HORIZON_Y + 42 - near.height, near.width, near.height);
}

function traceGround(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(-10, WORLD_HEIGHT + 10);
  for (let x = -10; x <= WORLD_WIDTH + 10; x += 10) ctx.lineTo(x, groundTopY(x));
  ctx.lineTo(WORLD_WIDTH + 10, WORLD_HEIGHT + 10);
  ctx.closePath();
}

function drawMeadow(ctx: CanvasRenderingContext2D): void {
  const random = createRandom(42);

  const g = ctx.createLinearGradient(0, HORIZON_Y - 10, 0, WORLD_HEIGHT);
  g.addColorStop(0, '#b4e08a');
  g.addColorStop(0.25, '#9ad573');
  g.addColorStop(1, '#6cb84e');
  ctx.fillStyle = g;
  traceGround(ctx);
  ctx.fill();

  ctx.save();
  traceGround(ctx);
  ctx.clip();

  // Soft sunlit and shaded patches.
  for (let i = 0; i < 26; i++) {
    const x = randomBetween(random, -100, WORLD_WIDTH + 100);
    const y = randomBetween(random, HORIZON_Y + 20, WORLD_HEIGHT + 40);
    const d = depthScale(y);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(70, 140, 60, 0.12)' : 'rgba(210, 245, 160, 0.22)';
    ctx.beginPath();
    ctx.ellipse(
      x,
      y,
      randomBetween(random, 90, 220) * d,
      randomBetween(random, 18, 40) * d,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  // Little grass strokes for texture, denser and bigger towards the viewer.
  ctx.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = randomBetween(random, 0, WORLD_WIDTH);
    const t = Math.pow(random(), 0.8);
    const y = HORIZON_Y + 16 + t * (WORLD_HEIGHT - HORIZON_Y);
    if (pointInPolygon({ x, y }, LAKE)) continue;
    const d = depthScale(y);
    const h = randomBetween(random, 5, 9) * d;
    ctx.strokeStyle = random() < 0.7 ? 'rgba(60, 130, 50, 0.45)' : 'rgba(200, 240, 150, 0.6)';
    ctx.lineWidth = 2 * d;
    ctx.beginPath();
    ctx.moveTo(x - 3 * d, y - h);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 3 * d, y - h * 0.9);
    ctx.stroke();
  }
  ctx.restore();

  // Highlight where the meadow meets the hills.
  ctx.strokeStyle = 'rgba(220, 248, 170, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = -10; x <= WORLD_WIDTH + 10; x += 10) {
    if (x === -10) ctx.moveTo(x, groundTopY(x));
    else ctx.lineTo(x, groundTopY(x));
  }
  ctx.stroke();
}

function strokeVaryingPath(
  ctx: CanvasRenderingContext2D,
  points: readonly Vec2[],
  width: (p: Vec2) => number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    ctx.lineWidth = width(a);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function sampleOpenSpline(points: readonly Vec2[]): Vec2[] {
  // Reuse the closed sampler on a mirrored copy and keep the first half.
  const closed = sampleClosedSpline([...points, ...[...points].reverse().slice(1, -1)], 12);
  return closed.slice(0, (points.length - 1) * 12 + 1);
}

function drawFootpath(ctx: CanvasRenderingContext2D): void {
  const pts = sampleOpenSpline(FOOTPATH);
  const width = (p: Vec2) => 26 + 46 * (depthScale(p.y) - 0.62);
  strokeVaryingPath(ctx, pts, (p) => width(p) + 6, '#b8975c');
  strokeVaryingPath(ctx, pts, width, '#e8d29c');
  strokeVaryingPath(ctx, pts, (p) => width(p) * 0.35, 'rgba(255, 245, 215, 0.5)');

  const random = createRandom(7);
  for (let i = 0; i < 40; i++) {
    const p = pts[Math.floor(random() * pts.length)]!;
    const w = width(p) * 0.4;
    const d = depthScale(p.y);
    ctx.fillStyle = random() < 0.5 ? '#c9ad73' : '#f3e4bb';
    ctx.beginPath();
    ctx.ellipse(
      p.x + randomBetween(random, -w, w),
      p.y + randomBetween(random, -w * 0.5, w * 0.5),
      2.6 * d,
      1.8 * d,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function drawShore(ctx: CanvasRenderingContext2D): void {
  ctx.lineJoin = 'round';
  ctx.beginPath();
  tracePolygon(ctx, LAKE);
  ctx.strokeStyle = '#8f7a4c';
  ctx.lineWidth = SHORE_WIDTH * 2 + 6;
  ctx.stroke();
  ctx.strokeStyle = '#ecd8a4';
  ctx.lineWidth = SHORE_WIDTH * 2;
  ctx.stroke();
  ctx.strokeStyle = '#d4b97e';
  ctx.lineWidth = SHORE_WIDTH;
  ctx.stroke();
}

function drawLakeBed(ctx: CanvasRenderingContext2D): void {
  const { minX, minY, maxX, maxY } = LAKE_BOUNDS;
  ctx.save();
  ctx.beginPath();
  tracePolygon(ctx, LAKE);
  ctx.clip();

  const g = ctx.createLinearGradient(0, minY, 0, maxY);
  g.addColorStop(0, '#9fdcf5');
  g.addColorStop(0.3, '#5db6e3');
  g.addColorStop(1, '#2f86c6');
  ctx.fillStyle = g;
  ctx.fillRect(minX - 10, minY - 10, maxX - minX + 20, maxY - minY + 20);

  // Deeper water in the middle.
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2 + 30;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.3);
  const deep = ctx.createRadialGradient(0, 0, 0, 0, 0, (maxX - minX) * 0.45);
  deep.addColorStop(0, 'rgba(20, 90, 160, 0.35)');
  deep.addColorStop(1, 'rgba(20, 90, 160, 0)');
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.arc(0, 0, (maxX - minX) * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Lighter shallow rim along the shore.
  ctx.beginPath();
  tracePolygon(ctx, LAKE);
  ctx.strokeStyle = 'rgba(170, 230, 245, 0.55)';
  ctx.lineWidth = 40;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200, 240, 250, 0.5)';
  ctx.lineWidth = 16;
  ctx.stroke();

  // Reflection of the far shore greenery.
  ctx.fillStyle = 'rgba(70, 150, 90, 0.18)';
  ctx.fillRect(minX, minY, maxX - minX, 26);
  ctx.restore();

  ctx.beginPath();
  tracePolygon(ctx, LAKE);
  ctx.strokeStyle = OUTLINE;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
}
