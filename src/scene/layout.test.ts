import { describe, expect, it } from 'vitest';
import { PROPS as PROP_INFO } from '../generated/assets';
import {
  CLOUDS,
  HORIZON_Y,
  LAKE_BOUNDS,
  LILY_PADS,
  PROPS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  isInLake,
  isInSky,
  isOnLand,
} from './layout';

describe('world regions', () => {
  it('has a lake fully inside the ground area', () => {
    expect(LAKE_BOUNDS.minX).toBeGreaterThan(0);
    expect(LAKE_BOUNDS.maxX).toBeLessThan(WORLD_WIDTH);
    expect(LAKE_BOUNDS.minY).toBeGreaterThan(HORIZON_Y);
    expect(LAKE_BOUNDS.maxY).toBeLessThan(WORLD_HEIGHT);
  });

  it('classifies sky, water and land', () => {
    expect(isInSky({ x: 960, y: 200 })).toBe(true);
    expect(isInLake({ x: 1250, y: 800 })).toBe(true);
    expect(isOnLand({ x: 1250, y: 800 })).toBe(false);
    expect(isOnLand({ x: 300, y: 900 })).toBe(true);
    expect(isInLake({ x: 300, y: 900 })).toBe(false);
    expect(isOnLand({ x: 300, y: 300 })).toBe(false);
  });
});

describe('scenery placement', () => {
  it('only references generated props', () => {
    for (const p of [...PROPS, ...CLOUDS, ...LILY_PADS]) {
      expect(PROP_INFO[p.prop], p.prop).toBeDefined();
    }
  });

  it('floats every lily pad on the lake', () => {
    for (const pad of LILY_PADS) expect(isInLake(pad), `${pad.x},${pad.y}`).toBe(true);
  });

  it('keeps grass and flowers out of the water', () => {
    for (const p of PROPS.filter(
      (p) => p.prop.startsWith('grass') || p.prop.startsWith('flowers'),
    )) {
      expect(isInLake(p), `${p.prop} at ${p.x},${p.y}`).toBe(false);
    }
  });

  it('is sorted back to front', () => {
    for (let i = 1; i < PROPS.length; i++) {
      expect(PROPS[i]!.y).toBeGreaterThanOrEqual(PROPS[i - 1]!.y);
    }
  });
});
