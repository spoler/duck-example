// World layout: where the sky, land and lake are, and where scenery sits.
// The world is a 480x270 pixel stage (one world unit = one art pixel), scaled
// up by a whole number to fill the window. Gameplay code (ducks) should use
// the helpers below to decide where a duck may walk, swim or fly.

import {
  distanceToPolygonEdge,
  pointAlongPolygon,
  pointInPolygon,
  polygonBounds,
  sampleClosedSpline,
  type Vec2,
} from '../engine/geometry';
import { createRandom, randomBetween } from '../engine/random';
import type { PropName } from '../generated/assets';

export const WORLD_WIDTH = 480;
export const WORLD_HEIGHT = 270;

/** Sky occupies everything above this line (the ground starts around it). */
export const HORIZON_Y = 150;

export const SUN = { x: 385, y: 38 };

/** Top edge of the ground at a given x (gently rolling), in whole pixels. */
export function groundTopY(x: number): number {
  return Math.round(HORIZON_Y + 2 * Math.sin(x * 0.018 + 0.8) + 1.25 * Math.sin(x * 0.044 + 2.1));
}

/** 0 at the horizon, 1 at the bottom of the screen (nearer to the viewer). */
export function depthT(y: number): number {
  return Math.min(1, Math.max(0, (y - HORIZON_Y) / (WORLD_HEIGHT - HORIZON_Y)));
}

/** Control points of the lake shoreline; sampled into a smooth polygon below. */
const LAKE_CONTROL_POINTS: Vec2[] = [
  { x: 160, y: 197.5 },
  { x: 175, y: 175.5 },
  { x: 215, y: 165.5 },
  { x: 270, y: 162.5 },
  { x: 330, y: 163.5 },
  { x: 390, y: 167 },
  { x: 440, y: 175.5 },
  { x: 462.5, y: 193 },
  { x: 455, y: 215 },
  { x: 420, y: 230 },
  { x: 360, y: 237.5 },
  { x: 290, y: 238.75 },
  { x: 225, y: 233.75 },
  { x: 180, y: 220 },
];

export const LAKE: readonly Vec2[] = sampleClosedSpline(LAKE_CONTROL_POINTS, 20);
export const LAKE_BOUNDS = polygonBounds(LAKE);

/** Width of the sandy shore band around the lake, in pixels. */
export const SHORE_WIDTH = 3;

/** Sandy footpath from the bottom-left corner to the lake shore. */
export const FOOTPATH: readonly Vec2[] = [
  { x: 30, y: 276 },
  { x: 65, y: 252.5 },
  { x: 107.5, y: 240 },
  { x: 140, y: 225 },
  { x: 162.5, y: 212.5 },
];

// ---------------------------------------------------------------------------
// Queries for gameplay

export function isInLake(p: Vec2): boolean {
  return pointInPolygon(p, LAKE);
}

/** True when a point is on dry, walkable ground (not water, not sky). */
export function isOnLand(p: Vec2): boolean {
  if (p.x < 0 || p.x > WORLD_WIDTH || p.y > WORLD_HEIGHT) return false;
  if (p.y < groundTopY(p.x) + 6) return false;
  return !isInLake(p) && distanceToPolygonEdge(p, LAKE) > SHORE_WIDTH;
}

/** True when a point is in open sky where a duck can fly. */
export function isInSky(p: Vec2): boolean {
  return p.x >= 0 && p.x <= WORLD_WIDTH && p.y >= 0 && p.y < groundTopY(p.x) - 10;
}

// ---------------------------------------------------------------------------
// Ducks

/** Ducks present at the start (3 to 5), spread over land, lake and sky. */
export const DUCK_INITIAL_COUNT = 4;
/** Clicking adds ducks until this many are on screen. */
export const DUCK_MAX_COUNT = 24;
/** A cruising duck keeps its height between these two values (always open sky). */
export const SKY_FLIGHT_MIN_Y = 26;
export const SKY_FLIGHT_MAX_Y = 118;

export type DuckMode = 'walk' | 'swim' | 'fly';

/** How a duck placed at `p` moves, or null when `p` is neither lake, meadow nor open sky. */
export function duckModeAt(p: Vec2): DuckMode | null {
  if (isInLake(p)) return 'swim';
  if (isOnLand(p)) return 'walk';
  if (isInSky(p)) return 'fly';
  return null;
}

/** How far (in pixels) a click on a dead spot may be moved to reach a spot that fits a duck. */
const SPAWN_SNAP_RADIUS = 30;

/**
 * Where a duck clicked at `p` appears. `p` itself when sky, meadow or lake fit
 * there; otherwise (treeline band, shore band) the nearest spot that does.
 * Null only when nothing fits within the snap radius.
 */
export function duckSpawnPoint(p: Vec2): { mode: DuckMode; point: Vec2 } | null {
  const own = duckModeAt(p);
  if (own) return { mode: own, point: p };
  for (let r = 1; r <= SPAWN_SNAP_RADIUS; r++) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const point = {
        x: Math.round(p.x + Math.cos(angle) * r),
        y: Math.round(p.y + Math.sin(angle) * r),
      };
      const mode = duckModeAt(point);
      if (mode) return { mode, point };
    }
  }
  return null;
}

/** A random spot inside the lake, at least `margin` pixels from the shoreline. */
export function randomLakePoint(random: () => number, margin = 8): Vec2 {
  for (let i = 0; i < 200; i++) {
    const p = {
      x: randomBetween(random, LAKE_BOUNDS.minX, LAKE_BOUNDS.maxX),
      y: randomBetween(random, LAKE_BOUNDS.minY, LAKE_BOUNDS.maxY),
    };
    if (isInLake(p) && distanceToPolygonEdge(p, LAKE) > margin) return p;
  }
  return { x: 312, y: 200 };
}

/** A random spot on the meadow, away from the water's edge. */
export function randomLandPoint(random: () => number): Vec2 {
  for (let i = 0; i < 200; i++) {
    const p = {
      x: randomBetween(random, 10, WORLD_WIDTH - 10),
      y: randomBetween(random, HORIZON_Y + 14, WORLD_HEIGHT - 6),
    };
    if (isOnLand(p) && distanceToPolygonEdge(p, LAKE) > SHORE_WIDTH + 6) return p;
  }
  return { x: 75, y: 225 };
}

/** Distance from a point to the footpath centre line. */
export function distanceToFootpath(p: Vec2): number {
  let best = Infinity;
  for (let i = 0; i < FOOTPATH.length - 1; i++) {
    const a = FOOTPATH[i]!;
    const b = FOOTPATH[i + 1]!;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const t = Math.max(
      0,
      Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / (abx * abx + aby * aby)),
    );
    best = Math.min(best, Math.hypot(a.x + abx * t - p.x, a.y + aby * t - p.y));
  }
  return best;
}

/** Half width of the footpath at a given depth. */
export function footpathHalfWidth(y: number): number {
  return 3 + 6 * depthT(y);
}

// ---------------------------------------------------------------------------
// Scenery placement (all positions are whole pixels)

export interface PropPlacement {
  prop: PropName;
  x: number;
  y: number;
  flip: boolean;
}

export interface CloudPlacement {
  prop: PropName;
  x: number;
  y: number;
  /** Pixels per second. */
  speed: number;
}

export interface LilyPadPlacement {
  prop: PropName;
  x: number;
  y: number;
  flip: boolean;
  phase: number;
}

const random = createRandom(20261202);

export const CLOUDS: CloudPlacement[] = [
  { prop: 'cloud-c', x: 30, y: 30, speed: 3.5 },
  { prop: 'cloud-b', x: 155, y: 18, speed: 2.5 },
  { prop: 'cloud-a', x: 260, y: 52, speed: 4 },
  { prop: 'cloud-d', x: 325, y: 78, speed: 1.75 },
  { prop: 'cloud-b', x: 445, y: 28, speed: 2.25 },
  { prop: 'cloud-d', x: 105, y: 84, speed: 1.5 },
  { prop: 'cloud-c', x: 560, y: 64, speed: 2 },
];

export const LILY_PADS: LilyPadPlacement[] = [
  { prop: 'lilypad-a', x: 220, y: 190, flip: false, phase: 0.2 },
  { prop: 'lilypad-flower', x: 238, y: 203, flip: false, phase: 1.4 },
  { prop: 'lilypad-b', x: 207, y: 206, flip: true, phase: 2.2 },
  { prop: 'lilypad-b', x: 302, y: 223, flip: false, phase: 3.1 },
  { prop: 'lilypad-a', x: 360, y: 178, flip: true, phase: 0.9 },
  { prop: 'lilypad-flower', x: 375, y: 184, flip: true, phase: 2.7 },
  { prop: 'lilypad-a', x: 410, y: 212, flip: false, phase: 4.2 },
  { prop: 'lilypad-b', x: 425, y: 200, flip: true, phase: 5.1 },
];

const reedsAlongShore = (t: number, prop: PropName, flip = false): PropPlacement => {
  const p = pointAlongPolygon(LAKE, t);
  return { prop, x: Math.round(p.x), y: Math.round(p.y) + 1, flip };
};

/** Fixed, hand placed scenery. */
const HAND_PLACED: PropPlacement[] = [
  // Back meadow, left
  { prop: 'tree-pine', x: 18, y: 164, flip: false },
  { prop: 'tree-oak', x: 61, y: 168, flip: false },
  { prop: 'tree-pine-small', x: 99, y: 160, flip: true },
  { prop: 'tree-oak-small', x: 130, y: 163, flip: true },
  { prop: 'bush-b', x: 35, y: 173, flip: false },
  // Far shore
  { prop: 'bush-a', x: 190, y: 166, flip: false },
  { prop: 'tree-pine-small', x: 245, y: 160, flip: false },
  { prop: 'bush-b', x: 312, y: 160, flip: true },
  { prop: 'tree-oak-small', x: 350, y: 161, flip: false },
  { prop: 'bush-a', x: 415, y: 166, flip: true },
  // Right edge
  { prop: 'tree-oak', x: 471, y: 173, flip: true },
  // Rocks
  { prop: 'rock-a', x: 164, y: 226, flip: false },
  { prop: 'rock-b', x: 178, y: 230, flip: true },
  { prop: 'rock-b', x: 452, y: 228, flip: false },
  { prop: 'rock-a', x: 90, y: 215, flip: true },
  // Reeds around the lake
  reedsAlongShore(0.0, 'reeds-a'),
  reedsAlongShore(0.025, 'reeds-c', true),
  reedsAlongShore(0.94, 'reeds-b'),
  reedsAlongShore(0.35, 'reeds-c'),
  reedsAlongShore(0.43, 'reeds-a', true),
  reedsAlongShore(0.465, 'reeds-b'),
  reedsAlongShore(0.655, 'reeds-c'),
  reedsAlongShore(0.885, 'reeds-b', true),
];

const FLOWERS: PropName[] = ['flowers-white', 'flowers-yellow', 'flowers-pink'];

/** Bigger tufts nearer the viewer stand in for perspective (pixel art is never scaled). */
function grassForDepth(y: number): PropName {
  const t = depthT(y);
  if (t < 0.35) return 'grass-a';
  if (t < 0.72) return 'grass-b';
  return 'grass-c';
}

function scatter(count: number, pick: (y: number) => PropName, minY: number): PropPlacement[] {
  const out: PropPlacement[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 50) {
    const x = Math.round(randomBetween(random, 3, WORLD_WIDTH - 3));
    const y = Math.round(randomBetween(random, minY, WORLD_HEIGHT + 2));
    const p = { x, y };
    if (y < groundTopY(x) + 8) continue;
    if (isInLake(p) || distanceToPolygonEdge(p, LAKE) < SHORE_WIDTH + 4) continue;
    if (distanceToFootpath(p) < footpathHalfWidth(y) + 4) continue;
    out.push({ prop: pick(y), x, y, flip: random() < 0.5 });
  }
  return out;
}

/** Tall grass along the bottom edge frames the scene. */
function foregroundFringe(): PropPlacement[] {
  const out: PropPlacement[] = [];
  for (let x = -4; x < WORLD_WIDTH + 14; x += Math.round(randomBetween(random, 14, 26))) {
    out.push({
      prop: 'grass-c',
      x,
      y: WORLD_HEIGHT + Math.round(randomBetween(random, 1, 4)),
      flip: random() < 0.5,
    });
  }
  return out;
}

/** All depth-sorted scenery (sorted by base y so nearer things draw on top). */
export const PROPS: PropPlacement[] = [
  ...HAND_PLACED,
  ...scatter(70, grassForDepth, HORIZON_Y + 10),
  ...scatter(16, () => FLOWERS[Math.floor(random() * FLOWERS.length)]!, HORIZON_Y + 15),
  ...foregroundFringe(),
].sort((a, b) => a.y - b.y);
