export interface Viewport {
  /** CSS size of the canvas element. */
  cssWidth: number;
  cssHeight: number;
  /** Device pixels per world pixel. Whole numbers keep every art pixel the same size. */
  pixelScale: number;
}

/**
 * Fits a low resolution pixel stage into the window. It uses the largest
 * whole-number scale in device pixels, so pixels stay crisp and square, and
 * only falls back to a fractional scale when the window is smaller than the
 * stage itself.
 */
export function fitViewport(
  availableWidth: number,
  availableHeight: number,
  worldWidth: number,
  worldHeight: number,
  devicePixelRatio: number,
): Viewport {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const deviceW = Math.max(1, availableWidth) * ratio;
  const deviceH = Math.max(1, availableHeight) * ratio;
  const fit = Math.min(deviceW / worldWidth, deviceH / worldHeight);
  const pixelScale = fit >= 1 ? Math.floor(fit) : fit;
  return {
    cssWidth: (worldWidth * pixelScale) / ratio,
    cssHeight: (worldHeight * pixelScale) / ratio,
    pixelScale,
  };
}

/**
 * Converts a pointer position in the page to the world pixel under it, given
 * the canvas's on-screen rectangle. Returns whole pixels, or null when the
 * pointer is outside the stage.
 */
export function clientToWorld(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  worldWidth: number,
  worldHeight: number,
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = Math.floor(((clientX - rect.left) / rect.width) * worldWidth);
  const y = Math.floor(((clientY - rect.top) / rect.height) * worldHeight);
  if (x < 0 || y < 0 || x >= worldWidth || y >= worldHeight) return null;
  return { x, y };
}
