import { COLORS } from '../engine/colors';
import { createCanvas, ditherRamp, packColor } from '../engine/pixels';
import { PROPS as PROP_INFO } from '../generated/assets';
import { CLOUDS, HORIZON_Y, SUN, WORLD_WIDTH, type CloudPlacement } from './layout';
import { drawProp } from './props';
import type { PropImages } from './types';

/** Banded, dithered sky gradient painted once. */
export function buildSkyLayer(): HTMLCanvasElement {
  const height = HORIZON_Y + 12;
  const { canvas, ctx } = createCanvas(WORLD_WIDTH, height);
  const img = ctx.createImageData(WORLD_WIDTH, height);
  const buf = new Uint32Array(img.data.buffer);
  const ramp = COLORS.sky.map((c) => packColor(c));
  for (let y = 0; y < height; y++) {
    const t = Math.pow(y / (height - 1), 1.15);
    for (let x = 0; x < WORLD_WIDTH; x++) buf[y * WORLD_WIDTH + x] = ditherRamp(ramp, t, x, y);
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function drawSun(ctx: CanvasRenderingContext2D, images: PropImages, time: number): void {
  const info = PROP_INFO.sun;
  const frame = Math.floor(time * 1.25) % info.frames;
  drawProp(ctx, images.sun, info, frame, SUN.x, SUN.y, false);
}

/** Clouds drifting left to right in whole-pixel steps, wrapping around the stage. */
export class Clouds {
  private readonly clouds: CloudPlacement[];

  constructor(private readonly images: PropImages) {
    this.clouds = CLOUDS.map((c) => ({ ...c }));
  }

  update(dt: number): void {
    for (const c of this.clouds) {
      const info = PROP_INFO[c.prop];
      c.x += c.speed * dt;
      if (c.x - info.anchorX > WORLD_WIDTH + 4) c.x = -(info.width - info.anchorX) - 4;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const c of this.clouds) {
      drawProp(ctx, this.images[c.prop], PROP_INFO[c.prop], 0, c.x, c.y, false);
    }
  }
}
