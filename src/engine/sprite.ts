import type { SpriteAnimation } from '../generated/assets';

export interface DrawSpriteOptions {
  /** Mirror horizontally (sprites face right by default). */
  flip?: boolean;
  /** Extra scale on top of the sprite's world size. */
  scale?: number;
  alpha?: number;
}

/** Frame index for an animation that has been playing for `elapsed` seconds. */
export function frameAt(anim: SpriteAnimation, elapsed: number, loop = true): number {
  const frame = Math.floor(Math.max(0, elapsed) * anim.fps);
  return loop ? frame % anim.frames : Math.min(frame, anim.frames - 1);
}

/**
 * Draws one frame of a horizontal sprite sheet so that the animation's anchor
 * (feet, waterline or body centre) lands exactly on (x, y), also when flipped.
 */
export function drawSpriteFrame(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  anim: SpriteAnimation,
  frame: number,
  x: number,
  y: number,
  { flip = false, scale = 1, alpha = 1 }: DrawSpriteOptions = {},
): void {
  const index = ((Math.floor(frame) % anim.frames) + anim.frames) % anim.frames;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(flip ? -scale : scale, scale);
  ctx.drawImage(
    image,
    index * anim.frameWidth,
    0,
    anim.frameWidth,
    anim.frameHeight,
    -anim.anchorX,
    -anim.anchorY,
    anim.worldWidth,
    anim.worldHeight,
  );
  ctx.restore();
}
