import { describe, expect, it } from 'vitest';
import { createRandom } from '../engine/random';
import { Duck } from './duck';
import { Ducks } from './ducks';
import {
  DUCK_INITIAL_COUNT,
  DUCK_MAX_COUNT,
  LAKE,
  WORLD_WIDTH,
  duckModeAt,
  duckSpawnPoint,
  isInLake,
  isInSky,
  isOnLand,
} from './layout';
import type { Drawable, DuckImages } from './types';

const images = {} as DuckImages;
const LAND = { x: 75, y: 225 };
const LAKE_SPOT = { x: 312, y: 200 };
const SKY = { x: 240, y: 60 };

function step(duck: Duck, seconds: number, dt = 1 / 60, each?: () => void): void {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    duck.update(dt);
    each?.();
  }
}

describe('duckSpawnPoint', () => {
  it('keeps a fitting spot and moves a dead one a short way', () => {
    expect(duckSpawnPoint(SKY)).toEqual({ mode: 'fly', point: SKY });
    const moved = duckSpawnPoint({ x: 240, y: 145 });
    expect(moved).not.toBeNull();
    expect(duckModeAt(moved!.point)).toBe(moved!.mode);
  });
});

describe('duckModeAt', () => {
  it('maps the spot to a mode, and ignores shore and treeline', () => {
    expect(duckModeAt(SKY)).toBe('fly');
    expect(duckModeAt(LAND)).toBe('walk');
    expect(duckModeAt(LAKE_SPOT)).toBe('swim');
    expect(duckModeAt({ x: 240, y: 145 })).toBeNull();
  });

  it('handles the screen edges and the shoreline without throwing', () => {
    expect(duckModeAt({ x: 0, y: 0 })).toBe('fly');
    expect(duckModeAt({ x: WORLD_WIDTH, y: 50 })).toBe('fly');
    expect(duckModeAt({ x: WORLD_WIDTH + 5, y: 50 })).toBeNull();
    expect(duckModeAt({ x: -1, y: 50 })).toBeNull();
    const shore = LAKE[0]!;
    expect(duckModeAt(shore)).not.toBe('walk');
  });
});

describe('Duck movement', () => {
  it('walks only on land', () => {
    const duck = new Duck(images, createRandom(1), { mode: 'walk', ...LAND });
    let moved = false;
    step(duck, 120, 1 / 60, () => {
      if (duck.mode === 'walk') expect(isOnLand(duck)).toBe(true);
      if (duck.x !== LAND.x) moved = true;
    });
    expect(moved).toBe(true);
  });

  it('swims only in the lake', () => {
    const duck = new Duck(images, createRandom(2), { mode: 'swim', ...LAKE_SPOT });
    step(duck, 120, 1 / 60, () => {
      if (duck.mode === 'swim') expect(isInLake(duck)).toBe(true);
    });
  });

  it('keeps a cruising duck in open sky', () => {
    const duck = new Duck(images, createRandom(3), { mode: 'fly', ...SKY });
    step(duck, 30, 1 / 60, () => {
      if (duck.isCruising && duck.x >= 0 && duck.x <= WORLD_WIDTH) {
        expect(isInSky(duck)).toBe(true);
      }
    });
  });

  it('flies off screen, comes back and lands, then walks or swims again', () => {
    const duck = new Duck(images, createRandom(4), { mode: 'walk', ...LAND });
    duck.startTakeoff();
    expect(duck.mode).toBe('fly');
    let wentAway = false;
    let landed = false;
    step(duck, 90, 1 / 60, () => {
      if (duck.isOffScreen) wentAway = true;
      if (wentAway && duck.mode !== 'fly') landed = true;
    });
    expect(wentAway).toBe(true);
    expect(landed).toBe(true);
    expect(duck.mode === 'walk' ? isOnLand(duck) : isInLake(duck)).toBe(true);
  });

  it('moves the same distance at different frame rates', () => {
    const a = new Duck(images, createRandom(5), { mode: 'fly', ...SKY });
    const b = new Duck(images, createRandom(5), { mode: 'fly', ...SKY });
    step(a, 2, 1 / 30);
    step(b, 2, 1 / 60);
    expect(a.x).toBeCloseTo(b.x, 1);
  });
});

describe('Ducks', () => {
  const makeHost = () => {
    const added: Drawable[] = [];
    return { added, addEntity: (e: Drawable) => added.push(e) };
  };

  it('starts with 3 to 5 ducks spread over land, lake and sky', () => {
    const host = makeHost();
    const ducks = new Ducks(images, host);
    ducks.populate();
    expect(DUCK_INITIAL_COUNT).toBeGreaterThanOrEqual(3);
    expect(DUCK_INITIAL_COUNT).toBeLessThanOrEqual(5);
    expect(ducks.count).toBe(DUCK_INITIAL_COUNT);
    expect(host.added).toHaveLength(DUCK_INITIAL_COUNT);
    const modes = new Set(ducks.all.map((d) => d.mode));
    expect(modes).toEqual(new Set(['walk', 'swim', 'fly']));
  });

  it('spawns a duck for the spot clicked', () => {
    const ducks = new Ducks(images, makeHost());
    expect(ducks.spawnAt(SKY)?.mode).toBe('fly');
    expect(ducks.spawnAt(LAND)?.mode).toBe('walk');
    expect(ducks.spawnAt(LAKE_SPOT)?.mode).toBe('swim');
    expect(ducks.count).toBe(3);
  });

  it('adds a duck for a click anywhere, moving dead spots to the nearest valid one', () => {
    const ducks = new Ducks(images, makeHost());
    const treeline = ducks.spawnAt({ x: 240, y: 145 });
    expect(treeline).not.toBeNull();
    expect(Math.hypot(treeline!.x - 240, treeline!.y - 145)).toBeLessThanOrEqual(30);
    expect(duckModeAt(treeline!)).toBe(treeline!.mode);
    const shore = LAKE[0]!;
    const onShore = ducks.spawnAt({ x: Math.round(shore.x), y: Math.round(shore.y) });
    expect(onShore).not.toBeNull();
    expect(duckModeAt(onShore!)).toBe(onShore!.mode);
    expect(ducks.count).toBe(2);
  });

  it('never exceeds the cap', () => {
    const ducks = new Ducks(images, makeHost());
    for (let i = 0; i < DUCK_MAX_COUNT + 10; i++) ducks.spawnAt(LAND);
    expect(ducks.count).toBe(DUCK_MAX_COUNT);
    expect(ducks.spawnAt(SKY)).toBeNull();
  });
});
