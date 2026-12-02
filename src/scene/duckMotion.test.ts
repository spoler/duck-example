import { describe, expect, it } from 'vitest';
import { createRandom } from '../engine/random';
import {
  FLY_MARGIN,
  SWIM_REGION,
  WALK_REGION,
  createWanderer,
  duckKindAt,
  flightX,
  flightY,
  stepWanderer,
} from './duckMotion';
import {
  FLYING_DUCKS,
  SWIMMING_DUCKS,
  WALKING_DUCKS,
  WORLD_WIDTH,
  isInLake,
  isInSky,
  isOnLand,
} from './layout';

describe('flying ducks', () => {
  it('has seven flyers that differ and fly both ways', () => {
    expect(FLYING_DUCKS).toHaveLength(7);
    expect(new Set(FLYING_DUCKS.map((d) => d.speed)).size).toBe(7);
    expect(new Set(FLYING_DUCKS.map((d) => d.y)).size).toBe(7);
    expect(new Set(FLYING_DUCKS.map((d) => d.phase)).size).toBe(7);
    expect(FLYING_DUCKS.some((d) => d.dir === 1)).toBe(true);
    expect(FLYING_DUCKS.some((d) => d.dir === -1)).toBe(true);
  });

  it('keeps every flyer in the sky for a full crossing and wrap', () => {
    for (const duck of FLYING_DUCKS) {
      const lap = (WORLD_WIDTH + 2 * FLY_MARGIN) / duck.speed;
      for (let age = 0; age <= lap * 2; age += 0.05) {
        const x = flightX(duck, age);
        const y = flightY(duck, age);
        expect(Number.isInteger(y)).toBe(true);
        if (x >= 0 && x <= WORLD_WIDTH) {
          expect(isInSky({ x: Math.round(x), y }), `${duck.x},${duck.y} age ${age}`).toBe(true);
        }
      }
    }
  });

  it('only wraps while fully off-screen', () => {
    for (const duck of FLYING_DUCKS) {
      let last = flightX(duck, 0);
      for (let age = 0.02; age < 120; age += 0.02) {
        const x = flightX(duck, age);
        if (Math.abs(x - last) > 100) {
          // A jump: both ends must be outside the stage, sprite half width (16) included.
          for (const edge of [last, x]) expect(edge < -16 || edge > WORLD_WIDTH + 16).toBe(true);
        }
        last = x;
      }
    }
  });

  it('is deterministic', () => {
    const duck = FLYING_DUCKS[2]!;
    expect(flightX(duck, 12.5)).toBe(flightX(duck, 12.5));
    expect(flightY(duck, 12.5)).toBe(flightY(duck, 12.5));
  });

  it('starts exactly at its own altitude and stays in the sky, even when added at the very top or treeline', () => {
    for (const y of [0, 1, 5, 60, 120, 135, 136]) {
      for (const x of [0, 1, 240, 479]) {
        if (!isInSky({ x, y })) continue;
        for (const dir of [1, -1] as const) {
          const duck = { x, y, speed: 20, dir, phase: 2.3 };
          expect(flightY(duck, 0), `start ${x},${y}`).toBe(y);
          expect(flightX(duck, 0)).toBe(x);
          for (let age = 0; age <= 60; age += 0.05) {
            const px = flightX(duck, age);
            const py = flightY(duck, age);
            expect(Number.isInteger(py)).toBe(true);
            if (px >= 0 && px <= WORLD_WIDTH) {
              expect(isInSky({ x: Math.round(px), y: py }), `${x},${y} age ${age}`).toBe(true);
            }
          }
        }
      }
    }
  });

  it('flies in the direction it faces', () => {
    for (const duck of FLYING_DUCKS) {
      const dx = flightX(duck, 0.5) - flightX(duck, 0);
      expect(Math.sign(dx)).toBe(duck.dir);
    }
  });
});

describe('swimming and walking ducks', () => {
  it('starts every duck in its own region', () => {
    for (const d of SWIMMING_DUCKS) expect(SWIM_REGION.contains(d), `${d.x},${d.y}`).toBe(true);
    for (const d of WALKING_DUCKS) expect(WALK_REGION.contains(d), `${d.x},${d.y}`).toBe(true);
    expect(SWIMMING_DUCKS).toHaveLength(3);
    expect(WALKING_DUCKS).toHaveLength(2);
  });

  it('keeps swimmers in the lake and walkers on land over a long run', () => {
    const runs = [
      { ducks: SWIMMING_DUCKS, region: SWIM_REGION, speed: 9, inside: isInLake },
      { ducks: WALKING_DUCKS, region: WALK_REGION, speed: 12, inside: isOnLand },
    ];
    for (const { ducks, region, speed, inside } of runs) {
      for (const d of ducks) {
        const w = createWanderer(d.x, d.y);
        const random = createRandom(d.seed);
        let moved = 0;
        for (let i = 0; i < 20000; i++) {
          stepWanderer(w, 1 / 60, speed, region, random);
          const p = { x: Math.round(w.x), y: Math.round(w.y) };
          expect(inside(p), `${d.seed} step ${i} at ${p.x},${p.y}`).toBe(true);
          if (w.moving) moved++;
        }
        expect(moved).toBeGreaterThan(1000);
      }
    }
  });

  it('walks inwards and stays on land when added right at the edge of the stage', () => {
    // Left, right and bottom edges, plus the bottom corners.
    const starts = [
      { x: 0, y: 225 },
      { x: 2, y: 225 },
      { x: 479, y: 240 },
      { x: 477, y: 240 },
      { x: 75, y: 269 },
      { x: 0, y: 269 },
      { x: 479, y: 269 },
    ];
    for (const start of starts) {
      expect(isOnLand(start), `${start.x},${start.y}`).toBe(true);
      const w = createWanderer(start.x, start.y);
      const random = createRandom(start.x * 7 + start.y);
      let moved = 0;
      let wasInside = false;
      for (let i = 0; i < 6000; i++) {
        stepWanderer(w, 1 / 60, 12, WALK_REGION, random);
        const p = { x: Math.round(w.x), y: Math.round(w.y) };
        expect(isOnLand(p), `${start.x},${start.y} step ${i} at ${p.x},${p.y}`).toBe(true);
        if (WALK_REGION.contains(p)) wasInside = true;
        if (w.moving) moved++;
      }
      expect(moved, `${start.x},${start.y} should not get stuck`).toBeGreaterThan(500);
      expect(wasInside, `${start.x},${start.y} should reach open ground`).toBe(true);
    }
  });

  it('faces the way it moves', () => {
    const w = createWanderer(260, 200);
    w.target = { x: 300, y: 200 };
    stepWanderer(w, 0.1, 9, SWIM_REGION, createRandom(1));
    expect(w.facing).toBe(1);
    w.target = { x: 250, y: 200 };
    stepWanderer(w, 0.1, 9, SWIM_REGION, createRandom(1));
    expect(w.facing).toBe(-1);
  });
});

describe('which duck a click adds', () => {
  it('picks flyers in the sky, swimmers on the lake and walkers on land', () => {
    expect(duckKindAt({ x: 240, y: 60 })).toBe('fly');
    expect(duckKindAt({ x: 312, y: 200 })).toBe('swim');
    expect(duckKindAt({ x: 75, y: 225 })).toBe('walk');
  });

  it('adds a duck right at the edges of the stage, even if it will be cut off', () => {
    expect(duckKindAt({ x: 0, y: 0 })).toBe('fly');
    expect(duckKindAt({ x: 240, y: 0 })).toBe('fly');
    expect(duckKindAt({ x: 479, y: 0 })).toBe('fly');
    expect(duckKindAt({ x: 0, y: 60 })).toBe('fly');
    expect(duckKindAt({ x: 479, y: 60 })).toBe('fly');
    expect(duckKindAt({ x: 0, y: 225 })).toBe('walk');
    expect(duckKindAt({ x: 2, y: 225 })).toBe('walk');
    expect(duckKindAt({ x: 479, y: 240 })).toBe('walk');
    expect(duckKindAt({ x: 75, y: 269 })).toBe('walk');
    expect(duckKindAt({ x: 0, y: 269 })).toBe('walk');
    expect(duckKindAt({ x: 479, y: 269 })).toBe('walk');
  });

  it('adds nothing off the stage, on the shore band or in the horizon gap', () => {
    expect(duckKindAt({ x: -5, y: 60 })).toBeNull();
    expect(duckKindAt({ x: 240, y: 145 })).toBeNull();
    expect(duckKindAt({ x: 468, y: 300 })).toBeNull();
  });
});
