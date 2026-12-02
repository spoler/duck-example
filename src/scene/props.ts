import { PROPS as PROP_INFO, type PropImage } from '../generated/assets';
import { LILY_PADS, type LilyPadPlacement, type PropPlacement } from './layout';
import type { Drawable, PropImages } from './types';

/** Global wind strength (about 0.4..1.1), slowly gusting. */
export function windStrength(time: number): number {
  return 0.72 + 0.28 * Math.sin(time * 0.37) + 0.1 * Math.sin(time * 1.7 + 1);
}

/** Lean of a swaying prop in -1..1 (left..right). */
export function swayLean(x: number, time: number): number {
  const wind = windStrength(time);
  return Math.max(-1, Math.min(1, wind * (0.2 + 0.75 * Math.sin(time * 1.6 + x * 0.09))));
}

/** Which frame of a sway strip to show for a given lean. */
export function swayFrame(info: PropImage, lean: number): number {
  if (info.frames <= 1) return 0;
  return Math.round(((lean + 1) / 2) * (info.frames - 1));
}

/** Draws one frame of a prop with its anchor on (x, y), whole pixels only. */
export function drawProp(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  info: PropImage,
  frame: number,
  x: number,
  y: number,
  flip: boolean,
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const sx = frame * info.width;
  if (flip) {
    ctx.save();
    ctx.translate(px + 1, py);
    ctx.scale(-1, 1);
    ctx.drawImage(
      image,
      sx,
      0,
      info.width,
      info.height,
      -info.anchorX,
      -info.anchorY,
      info.width,
      info.height,
    );
    ctx.restore();
  } else {
    ctx.drawImage(
      image,
      sx,
      0,
      info.width,
      info.height,
      px - info.anchorX,
      py - info.anchorY,
      info.width,
      info.height,
    );
  }
}

/** A piece of static scenery in the depth-sorted layer. */
export class SceneryProp implements Drawable {
  readonly depthY: number;
  private readonly info: PropImage;

  constructor(
    private readonly placement: PropPlacement,
    private readonly image: HTMLImageElement,
  ) {
    this.depthY = placement.y;
    this.info = PROP_INFO[placement.prop];
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    const p = this.placement;
    // A flipped prop leans the other way inside its own image, so mirror the lean too.
    const lean = this.info.sway ? swayLean(p.x, time) * (p.flip ? -1 : 1) : 0;
    drawProp(ctx, this.image, this.info, swayFrame(this.info, lean), p.x, p.y, p.flip);
  }
}

/** Lily pads float on the lake surface, bobbing a pixel now and then. */
export class LilyPads {
  private readonly pads: readonly LilyPadPlacement[] = LILY_PADS;

  constructor(private readonly images: PropImages) {}

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    for (const pad of this.pads) {
      const bob = Math.sin(time * 1.3 + pad.phase) > 0.55 ? 1 : 0;
      drawProp(ctx, this.images[pad.prop], PROP_INFO[pad.prop], 0, pad.x, pad.y + bob, pad.flip);
    }
  }
}
