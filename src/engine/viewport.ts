export interface Viewport {
  /** CSS size of the canvas element. */
  cssWidth: number;
  cssHeight: number;
  /** Size of the canvas backing store in device pixels. */
  pixelWidth: number;
  pixelHeight: number;
  /** Device pixels per world unit. */
  scale: number;
}

/** Largest pixel ratio we render at; higher gives little visible gain for a lot of fill rate. */
export const MAX_PIXEL_RATIO = 2;

/**
 * Fits a fixed-size world into the available space while keeping its aspect
 * ratio (letterboxing the rest).
 */
export function fitViewport(
  availableWidth: number,
  availableHeight: number,
  worldWidth: number,
  worldHeight: number,
  devicePixelRatio: number,
): Viewport {
  const safeW = Math.max(1, availableWidth);
  const safeH = Math.max(1, availableHeight);
  const cssScale = Math.min(safeW / worldWidth, safeH / worldHeight);
  const cssWidth = Math.floor(worldWidth * cssScale);
  const cssHeight = Math.floor(worldHeight * cssScale);
  const ratio = Math.min(Math.max(devicePixelRatio || 1, 1), MAX_PIXEL_RATIO);
  const pixelWidth = Math.max(1, Math.round(cssWidth * ratio));
  const pixelHeight = Math.max(1, Math.round(cssHeight * ratio));
  return {
    cssWidth,
    cssHeight,
    pixelWidth,
    pixelHeight,
    scale: pixelWidth / worldWidth,
  };
}
