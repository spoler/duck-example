import type { PropName } from '../generated/assets';

export type PropImages = Record<PropName, HTMLImageElement>;

/**
 * Anything drawn in the depth-sorted layer (scenery now, ducks later).
 * Items with a larger `depthY` are nearer to the viewer and draw on top.
 */
export interface Drawable {
  readonly depthY: number;
  draw(ctx: CanvasRenderingContext2D, time: number): void;
}
