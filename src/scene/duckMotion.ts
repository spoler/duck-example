// Pure duck movement: no canvas, no images, so it can be unit tested.

import { distanceToPolygonEdge, type Vec2 } from '../engine/geometry';
import { randomBetween } from '../engine/random';
import {
  HORIZON_Y,
  LAKE,
  SHORE_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  groundTopY,
  isInLake,
  isInSky,
  isOnLand,
  type FlyerPlacement,
} from './layout';

// ---------------------------------------------------------------------------
// Flying

/** How far past the stage edge a flyer goes before it wraps (the sprite is 32 wide). */
export const FLY_MARGIN = 20;

const BOB_AMPLITUDE = 2;
const BOB_RATE = 2.6;

/** Horizontal position after flying for `age` seconds, wrapping fully off-screen. */
export function flightX(duck: FlyerPlacement, age: number): number {
  const span = WORLD_WIDTH + 2 * FLY_MARGIN;
  const raw = duck.x + duck.dir * duck.speed * age + FLY_MARGIN;
  return (((raw % span) + span) % span) - FLY_MARGIN;
}

/**
 * Altitude after `age` seconds: a gentle bob in whole pixels that starts at the
 * duck's own altitude (so a clicked duck appears exactly where it was clicked),
 * and never leaves the sky, even for a duck added right at the top or the
 * treeline. A duck near the top edge may be partly cut off by the stage.
 */
export function flightY(duck: FlyerPlacement, age: number): number {
  const bob =
    Math.round(BOB_AMPLITUDE * Math.sin(age * BOB_RATE + duck.phase)) -
    Math.round(BOB_AMPLITUDE * Math.sin(duck.phase));
  const x = Math.min(WORLD_WIDTH, Math.max(0, Math.round(flightX(duck, age))));
  const lowest = groundTopY(x) - 11;
  return Math.max(0, Math.min(lowest, duck.y + bob));
}

// ---------------------------------------------------------------------------
// Wandering on the lake and the meadow

export interface Region {
  /** Where a duck may stand while it wanders, and where it picks its next target. */
  contains(p: Vec2): boolean;
  /**
   * Ground a duck may cross while it walks back into the region. A duck added by
   * a click at the very edge of the stage starts outside `contains`; this lets it
   * walk inwards instead of getting stuck.
   */
  passable?(p: Vec2): boolean;
  /** Where to look for the next target. */
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

/** Open water, kept clear of the shore so a duck never overlaps the sand. */
export const SWIM_REGION: Region = {
  contains: (p) => isInLake(p) && distanceToPolygonEdge(p, LAKE) > SHORE_WIDTH + 1,
  bounds: { minX: 160, minY: 163, maxX: 463, maxY: 239 },
};

/**
 * Dry ground away from the shore and the stage edges. Ducks wander inside it;
 * a duck added at the very edge starts outside it and walks back in over
 * `passable` ground.
 */
export const WALK_REGION: Region = {
  contains: (p) =>
    p.x >= 8 &&
    p.x <= WORLD_WIDTH - 8 &&
    p.y <= WORLD_HEIGHT - 4 &&
    isOnLand(p) &&
    distanceToPolygonEdge(p, LAKE) > SHORE_WIDTH + 1,
  passable: isOnLand,
  bounds: { minX: 8, minY: HORIZON_Y + 10, maxX: WORLD_WIDTH - 8, maxY: WORLD_HEIGHT - 4 },
};

export interface Wanderer {
  x: number;
  y: number;
  target: Vec2 | null;
  /** Seconds left to stand still before choosing the next target. */
  pause: number;
  /** 1 faces right, -1 faces left. */
  facing: 1 | -1;
  moving: boolean;
}

export function createWanderer(x: number, y: number): Wanderer {
  return { x, y, target: null, pause: 0, facing: 1, moving: false };
}

/**
 * True when the straight line between two points stays inside the region. A
 * start outside the region may cross passable ground until it is inside; from
 * then on it has to stay inside.
 */
export function segmentClear(a: Vec2, b: Vec2, region: Region): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
  let inside = region.contains(a);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    if (region.contains(p)) inside = true;
    else if (inside || !region.passable?.(p)) return false;
  }
  return true;
}

function pickTarget(w: Wanderer, region: Region, random: () => number): Vec2 | null {
  const { minX, minY, maxX, maxY } = region.bounds;
  for (let i = 0; i < 30; i++) {
    const target = { x: randomBetween(random, minX, maxX), y: randomBetween(random, minY, maxY) };
    if (Math.hypot(target.x - w.x, target.y - w.y) < 12) continue;
    if (region.contains(target) && segmentClear(w, target, region)) return target;
  }
  return null;
}

/** Walks (or swims) towards a target, rests there for a moment, then picks another. */
export function stepWanderer(
  w: Wanderer,
  dt: number,
  speed: number,
  region: Region,
  random: () => number,
): void {
  if (w.pause > 0) {
    w.pause = Math.max(0, w.pause - dt);
    w.moving = false;
    return;
  }
  if (!w.target) {
    w.target = pickTarget(w, region, random);
    if (!w.target) {
      w.pause = 1;
      w.moving = false;
      return;
    }
  }
  const dx = w.target.x - w.x;
  const dy = w.target.y - w.y;
  const dist = Math.hypot(dx, dy);
  const step = speed * dt;
  if (dist <= step) {
    w.x = w.target.x;
    w.y = w.target.y;
    w.target = null;
    w.moving = false;
    w.pause = randomBetween(random, 1, 3);
    return;
  }
  w.x += (dx / dist) * step;
  w.y += (dy / dist) * step;
  w.moving = true;
  if (Math.abs(dx) > 0.01) w.facing = dx > 0 ? 1 : -1;
}

// ---------------------------------------------------------------------------
// Clicks

export type DuckKind = 'fly' | 'swim' | 'walk';

/**
 * Which kind of duck belongs at a point, or null when no duck fits there. Right
 * at the edge of the stage a duck may start partly cut off, so the edges count.
 */
export function duckKindAt(p: Vec2): DuckKind | null {
  if (isInSky(p)) return 'fly';
  if (SWIM_REGION.contains(p)) return 'swim';
  if (isOnLand(p)) return 'walk';
  return null;
}
