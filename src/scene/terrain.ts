import { COLORS } from '../engine/colors';
import { distanceToPolygonEdge, pointInPolygon } from '../engine/geometry';
import { createCanvas, ditherRamp, hash2, packColor } from '../engine/pixels';
import { PROPS as PROP_INFO } from '../generated/assets';
import {
  HORIZON_Y,
  LAKE,
  LAKE_BOUNDS,
  SHORE_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  depthT,
  distanceToFootpath,
  footpathHalfWidth,
  groundTopY,
} from './layout';
import type { PropImages } from './types';

/**
 * Everything that never moves (hills, meadow, footpath and the sandy shore) is
 * painted pixel by pixel once. Lake pixels are left transparent; the animated
 * water layer fills them.
 */
export function buildTerrainLayer(images: PropImages): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(WORLD_WIDTH, WORLD_HEIGHT);

  const far = PROP_INFO['hills-far'];
  ctx.drawImage(images['hills-far'], 0, HORIZON_Y + 8 - far.height);
  const near = PROP_INFO['hills-near'];
  ctx.drawImage(images['hills-near'], 0, HORIZON_Y + 11 - near.height);

  const img = ctx.getImageData(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  const buf = new Uint32Array(img.data.buffer);

  const grass = COLORS.grass.map((c) => packColor(c));
  const grassDark = packColor(COLORS.grassDark);
  const grassLight = packColor(COLORS.grassLight);
  const sand = packColor(COLORS.sand);
  const sandDark = packColor(COLORS.sandDark);
  const sandEdge = packColor(COLORS.sandEdge);

  const { minX, minY, maxX, maxY } = LAKE_BOUNDS;
  const margin = SHORE_WIDTH + 2;

  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let x = 0; x < WORLD_WIDTH; x++) {
      const top = groundTopY(x);
      if (y < top) continue;
      const i = y * WORLD_WIDTH + x;
      const p = { x: x + 0.5, y: y + 0.5 };

      // Lake and shore.
      if (x >= minX - margin && x <= maxX + margin && y >= minY - margin && y <= maxY + margin) {
        if (pointInPolygon(p, LAKE)) {
          buf[i] = 0;
          continue;
        }
        const d = distanceToPolygonEdge(p, LAKE);
        if (d <= SHORE_WIDTH) {
          buf[i] = d > SHORE_WIDTH - 0.9 ? sandEdge : d < 1.1 ? sandDark : sand;
          continue;
        }
      }

      // Footpath.
      const half = footpathHalfWidth(y);
      const dp = distanceToFootpath(p);
      if (dp <= half) {
        const pebble = hash2(x, y, 7) < 0.05;
        buf[i] = dp > half - 1 ? sandEdge : dp > half - 2 || pebble ? sandDark : sand;
        continue;
      }

      // Meadow: dithered depth gradient with a sprinkle of grass blades.
      if (y === top) {
        buf[i] = grassLight;
        continue;
      }
      const t = depthT(y);
      let color = ditherRamp(grass, t * 0.95 + 0.03, x, y);
      const h = hash2(x, y, 1);
      const density = 0.03 + t * 0.05;
      if (h < density) color = grassDark;
      else if (h < density * 1.5) color = grassLight;
      else if (hash2(x, y + 1, 1) < density) color = grassDark; // two pixel tall blades
      buf[i] = color;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}
