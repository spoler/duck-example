import { PROPS as PROP_INFO } from '../generated/assets';
import { LILY_PADS, type LilyPadPlacement, type PropPlacement } from './layout';
import type { Drawable, PropImages } from './types';

/** Global wind strength (0.4..1.1), slowly gusting. */
export function windStrength(time: number): number {
  return 0.72 + 0.28 * Math.sin(time * 0.37) + 0.1 * Math.sin(time * 1.7 + 1);
}

/** Horizontal shear applied to a swaying prop; the base stays planted. */
export function swaySkew(kind: PropPlacement['sway'], x: number, time: number): number {
  const wind = windStrength(time);
  switch (kind) {
    case 'grass':
      return wind * 0.13 * Math.sin(time * 2.1 + x * 0.015);
    case 'reed':
      return wind * (0.035 + 0.09 * Math.sin(time * 1.3 + x * 0.01));
    case 'tree':
      return wind * 0.016 * Math.sin(time * 0.9 + x * 0.01);
    case 'none':
      return 0;
  }
}

function drawImageAnchored(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  info: { width: number; height: number; anchorX: number; anchorY: number },
  x: number,
  y: number,
  scale: number,
  flip: boolean,
  skew = 0,
  rotation = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  if (skew !== 0) ctx.transform(1, 0, skew, 1, 0, 0);
  if (rotation !== 0) ctx.rotate(rotation);
  ctx.scale(flip ? -scale : scale, scale);
  ctx.drawImage(image, -info.anchorX, -info.anchorY, info.width, info.height);
  ctx.restore();
}

/** A piece of static scenery in the depth-sorted layer. */
export class SceneryProp implements Drawable {
  readonly depthY: number;

  constructor(
    private readonly placement: PropPlacement,
    private readonly image: HTMLImageElement,
  ) {
    this.depthY = placement.y;
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    const p = this.placement;
    drawImageAnchored(
      ctx,
      this.image,
      PROP_INFO[p.prop],
      p.x,
      p.y,
      p.scale,
      p.flip,
      swaySkew(p.sway, p.x, time),
    );
  }
}

/** Lily pads float on the lake surface, gently bobbing. */
export class LilyPads {
  private readonly pads: readonly LilyPadPlacement[] = LILY_PADS;

  constructor(private readonly images: PropImages) {}

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    for (const pad of this.pads) {
      const bob = Math.sin(time * 1.1 + pad.phase) * 1.4;
      const tilt = Math.sin(time * 0.8 + pad.phase * 1.3) * 0.03;
      drawImageAnchored(
        ctx,
        this.images[pad.prop],
        PROP_INFO[pad.prop],
        pad.x,
        pad.y + bob,
        pad.scale,
        pad.flip,
        0,
        tilt,
      );
    }
  }
}
