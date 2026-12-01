// World layout: where the sky, land and lake are, and where scenery sits.
// Everything is in world units (a fixed 1920x1080 stage). Gameplay code (ducks)
// should use the helpers at the bottom to decide where a duck may walk, swim
// or fly.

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

export const WORLD_WIDTH = 1920;
export const WORLD_HEIGHT = 1080;

/** Sky occupies everything above this line (ground starts around it). */
export const HORIZON_Y = 600;

export const SUN = { x: 1540, y: 150, radius: 62 };

/** Top edge of the ground at a given x (gently rolling). */
export function groundTopY(x: number): number {
  return HORIZON_Y + 8 * Math.sin(x * 0.0045 + 0.8) + 5 * Math.sin(x * 0.011 + 2.1);
}

/** Control points of the lake shoreline; sampled into a smooth polygon below. */
const LAKE_CONTROL_POINTS: Vec2[] = [
  { x: 640, y: 790 },
  { x: 700, y: 702 },
  { x: 860, y: 662 },
  { x: 1080, y: 650 },
  { x: 1320, y: 654 },
  { x: 1560, y: 668 },
  { x: 1760, y: 702 },
  { x: 1850, y: 772 },
  { x: 1820, y: 860 },
  { x: 1680, y: 920 },
  { x: 1440, y: 950 },
  { x: 1160, y: 955 },
  { x: 900, y: 935 },
  { x: 720, y: 880 },
];

export const LAKE: readonly Vec2[] = sampleClosedSpline(LAKE_CONTROL_POINTS, 20);
export const LAKE_BOUNDS = polygonBounds(LAKE);

/** Width of the sandy shore band drawn around the lake. */
export const SHORE_WIDTH = 14;

// ---------------------------------------------------------------------------
// Queries for gameplay

export function isInLake(p: Vec2): boolean {
  return pointInPolygon(p, LAKE);
}

/** True when a point is on dry, walkable ground (not water, not sky). */
export function isOnLand(p: Vec2): boolean {
  if (p.x < 0 || p.x > WORLD_WIDTH || p.y > WORLD_HEIGHT) return false;
  if (p.y < groundTopY(p.x) + 24) return false;
  return !isInLake(p) && distanceToPolygonEdge(p, LAKE) > SHORE_WIDTH;
}

/** True when a point is in open sky where a duck can fly. */
export function isInSky(p: Vec2): boolean {
  return p.x >= 0 && p.x <= WORLD_WIDTH && p.y >= 0 && p.y < groundTopY(p.x) - 40;
}

// ---------------------------------------------------------------------------
// Scenery placement

export type SwayKind = 'none' | 'grass' | 'reed' | 'tree';

export interface PropPlacement {
  prop: PropName;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
  sway: SwayKind;
}

export interface CloudPlacement {
  prop: PropName;
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
}

export interface LilyPadPlacement {
  prop: PropName;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
  phase: number;
}

/** Perspective factor: things further down the screen are closer and bigger. */
export function depthScale(y: number): number {
  const t = Math.min(1, Math.max(0, (y - HORIZON_Y) / (WORLD_HEIGHT - HORIZON_Y)));
  return 0.62 + 0.55 * t;
}

const random = createRandom(20261202);

export const CLOUDS: CloudPlacement[] = [
  { prop: 'cloud-c', x: 120, y: 120, scale: 1, speed: 14, alpha: 1 },
  { prop: 'cloud-b', x: 620, y: 70, scale: 0.9, speed: 10, alpha: 0.95 },
  { prop: 'cloud-a', x: 1040, y: 200, scale: 1.1, speed: 16, alpha: 1 },
  { prop: 'cloud-d', x: 1300, y: 300, scale: 1, speed: 7, alpha: 0.85 },
  { prop: 'cloud-b', x: 1780, y: 110, scale: 0.75, speed: 9, alpha: 0.9 },
  { prop: 'cloud-d', x: 420, y: 330, scale: 0.8, speed: 6, alpha: 0.8 },
  { prop: 'cloud-c', x: 2250, y: 250, scale: 0.7, speed: 8, alpha: 0.85 },
];

export const LILY_PADS: LilyPadPlacement[] = [
  { prop: 'lilypad-a', x: 880, y: 760, scale: 0.95, flip: false, phase: 0.2 },
  { prop: 'lilypad-flower', x: 950, y: 812, scale: 1.05, flip: false, phase: 1.4 },
  { prop: 'lilypad-b', x: 830, y: 822, scale: 1, flip: true, phase: 2.2 },
  { prop: 'lilypad-b', x: 1210, y: 892, scale: 1.1, flip: false, phase: 3.1 },
  { prop: 'lilypad-a', x: 1440, y: 708, scale: 0.75, flip: true, phase: 0.9 },
  { prop: 'lilypad-flower', x: 1500, y: 735, scale: 0.85, flip: true, phase: 2.7 },
  { prop: 'lilypad-a', x: 1640, y: 850, scale: 1.1, flip: false, phase: 4.2 },
  { prop: 'lilypad-b', x: 1700, y: 800, scale: 0.9, flip: true, phase: 5.1 },
];

const reedsAlongShore = (t: number, prop: PropName, scale: number, flip = false): PropPlacement => {
  const p = pointAlongPolygon(LAKE, t);
  return { prop, x: p.x, y: p.y + 4, scale: scale * depthScale(p.y), flip, sway: 'reed' };
};

/** Fixed, hand placed scenery. */
const HAND_PLACED: PropPlacement[] = [
  // Back meadow, left
  { prop: 'tree-pine', x: 70, y: 652, scale: 0.85, flip: false, sway: 'tree' },
  { prop: 'tree-oak', x: 245, y: 668, scale: 0.9, flip: false, sway: 'tree' },
  { prop: 'tree-pine-small', x: 395, y: 640, scale: 0.9, flip: true, sway: 'tree' },
  { prop: 'tree-oak-small', x: 520, y: 650, scale: 0.85, flip: true, sway: 'tree' },
  { prop: 'bush-b', x: 140, y: 690, scale: 0.7, flip: false, sway: 'none' },
  // Far shore
  { prop: 'bush-a', x: 760, y: 664, scale: 0.6, flip: false, sway: 'none' },
  { prop: 'tree-pine-small', x: 980, y: 638, scale: 0.7, flip: false, sway: 'tree' },
  { prop: 'bush-b', x: 1250, y: 640, scale: 0.55, flip: true, sway: 'none' },
  { prop: 'tree-oak-small', x: 1400, y: 642, scale: 0.62, flip: false, sway: 'tree' },
  { prop: 'bush-a', x: 1660, y: 664, scale: 0.6, flip: true, sway: 'none' },
  // Right edge
  { prop: 'tree-oak', x: 1885, y: 690, scale: 0.85, flip: true, sway: 'tree' },
  // Rocks
  { prop: 'rock-a', x: 655, y: 905, scale: 1, flip: false, sway: 'none' },
  { prop: 'rock-b', x: 712, y: 918, scale: 0.9, flip: true, sway: 'none' },
  { prop: 'rock-b', x: 1810, y: 912, scale: 1.1, flip: false, sway: 'none' },
  { prop: 'rock-a', x: 360, y: 860, scale: 0.75, flip: true, sway: 'none' },
  // Reeds around the lake
  reedsAlongShore(0.0, 'reeds-a', 1),
  reedsAlongShore(0.025, 'reeds-c', 0.9, true),
  reedsAlongShore(0.94, 'reeds-b', 1),
  reedsAlongShore(0.35, 'reeds-c', 0.9),
  reedsAlongShore(0.43, 'reeds-a', 1.05, true),
  reedsAlongShore(0.465, 'reeds-b', 0.95),
  reedsAlongShore(0.655, 'reeds-c', 0.8),
  reedsAlongShore(0.885, 'reeds-b', 0.9, true),
];

/** Sandy footpath from the bottom-left corner to the lake shore. */
export const FOOTPATH: readonly Vec2[] = [
  { x: 120, y: 1100 },
  { x: 260, y: 1010 },
  { x: 430, y: 960 },
  { x: 560, y: 900 },
  { x: 650, y: 850 },
];

function distanceToFootpath(p: Vec2): number {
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

const GRASS: PropName[] = ['grass-a', 'grass-b', 'grass-c'];
const FLOWERS: PropName[] = ['flowers-white', 'flowers-yellow', 'flowers-pink'];

function scatter(
  count: number,
  props: PropName[],
  minY: number,
  margin: number,
  scale: [number, number],
  sway: SwayKind,
): PropPlacement[] {
  const out: PropPlacement[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 50) {
    const x = randomBetween(random, 10, WORLD_WIDTH - 10);
    const y = randomBetween(random, minY, WORLD_HEIGHT + 10);
    const p = { x, y };
    if (y < groundTopY(x) + 30) continue;
    if (isInLake(p) || distanceToPolygonEdge(p, LAKE) < margin) continue;
    if (distanceToFootpath(p) < 40 * depthScale(y)) continue;
    const prop = props[Math.floor(random() * props.length)]!;
    out.push({
      prop,
      x,
      y,
      scale: randomBetween(random, scale[0], scale[1]) * depthScale(y),
      flip: random() < 0.5,
      sway,
    });
  }
  return out;
}

/** Big grass tufts along the bottom edge frame the scene. */
function foregroundFringe(): PropPlacement[] {
  const out: PropPlacement[] = [];
  for (let x = -20; x < WORLD_WIDTH + 60; x += randomBetween(random, 70, 120)) {
    out.push({
      prop: 'grass-c',
      x,
      y: WORLD_HEIGHT + randomBetween(random, 6, 18),
      scale: randomBetween(random, 1.1, 1.5),
      flip: random() < 0.5,
      sway: 'grass',
    });
  }
  return out;
}

/** All depth-sorted scenery (sorted by base y so nearer things draw on top). */
export const PROPS: PropPlacement[] = [
  ...HAND_PLACED,
  ...scatter(64, GRASS, HORIZON_Y + 40, 26, [0.75, 1.15], 'grass'),
  ...scatter(16, FLOWERS, HORIZON_Y + 60, 34, [0.85, 1.1], 'grass'),
  ...foregroundFringe(),
].sort((a, b) => a.y - b.y);
