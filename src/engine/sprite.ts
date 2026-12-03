import type { SpriteAnimation } from '../generated/assets';

export interface DrawSpriteOptions {
  /** Mirror horizontally (sprites face right by default). */
  flip?: boolean;
  alpha?: number;
}

/** Frame index for an animation that has been playing for `elapsed` seconds. */
export function frameAt(anim: SpriteAnimation, elapsed: number, loop = true): number {
  const frame = Math.floor(Math.max(0, elapsed) * anim.fps);
  return loop ? frame % anim.frames : Math.min(frame, anim.frames - 1);
}

/**
 * Draws one frame of a horizontal sprite sheet so that the animation's anchor
 * (feet, waterline or body centre) lands on (x, y). Positions are rounded to
 * whole pixels, and flipping mirrors around the anchor.
 */
export function drawSpriteFrame(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  anim: SpriteAnimation,
  frame: number,
  x: number,
  y: number,
  { flip = false, alpha = 1 }: DrawSpriteOptions = {},
): void {
  const index = ((Math.floor(frame) % anim.frames) + anim.frames) % anim.frames;
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.save();
  ctx.globalAlpha *= alpha;
  if (flip) {
    ctx.translate(px + 1, py);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(px, py);
  }
  ctx.drawImage(
    image,
    index * anim.frameWidth,
    0,
    anim.frameWidth,
    anim.frameHeight,
    -anim.anchorX,
    -anim.anchorY,
    anim.frameWidth,
    anim.frameHeight,
  );
  ctx.restore();
}
