import { describe, expect, it } from 'vitest';
import { DuckFlock, FlyingDuck, type Duck } from './ducks';
import {
  FLYING_DUCKS,
  SWIMMING_DUCKS,
  WALKING_DUCKS,
  WORLD_HEIGHT,
  isInLake,
  isInSky,
  isOnLand,
} from './layout';
import type { DuckImages } from './types';

// Each animation gets its own marker object, so a draw call tells us which animation was used.
const images = {
  idle: { name: 'idle' },
  walk: { name: 'walk' },
  swim: { name: 'swim' },
  fly: { name: 'fly' },
} as unknown as DuckImages;

type DrawCall = { name: string; args: unknown[] };

/** Draws a duck into a recording stand-in for the canvas context. */
function drawOnce(duck: Duck): DrawCall[] {
  const calls: DrawCall[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_t, prop) =>
      prop === 'globalAlpha'
        ? 1
        : (...args: unknown[]) => {
            calls.push({ name: String(prop), args });
          },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  duck.draw(ctx, 0);
  return calls;
}

const find = (calls: DrawCall[], name: string) => calls.filter((c) => c.name === name);

/** Which animation a duck drew with, and where, read back from its draw calls. */
function inspect(duck: Duck) {
  const calls = drawOnce(duck);
  const draw = find(calls, 'drawImage')[0]!;
  const move = find(calls, 'translate')[0]!;
  const mirrored = find(calls, 'scale').some((c) => c.args[0] === -1 && c.args[1] === 1);
  const image = draw.args[0] as unknown;
  const animation = (Object.keys(images) as (keyof DuckImages)[]).find((k) => images[k] === image);
  const [tx, ty] = move.args as [number, number];
  return {
    calls,
    animation,
    mirrored,
    // drawSpriteFrame shifts a mirrored sprite by one pixel; undo it to get the anchor pixel.
    x: mirrored ? tx - 1 : tx,
    y: ty,
  };
}

describe('starting flock', () => {
  it('has seven flyers, three swimmers and two walkers', () => {
    const flock = new DuckFlock(images);
    const used = flock.ducks.map((d) => inspect(d).animation);
    expect(flock.ducks).toHaveLength(12);
    expect(used.filter((a) => a === 'fly')).toHaveLength(7);
    expect(used.filter((a) => a === 'swim')).toHaveLength(3);
    // Walkers stand still (idle) until they pick their first target.
    expect(used.filter((a) => a === 'idle')).toHaveLength(2);
  });

  it('starts every duck where the layout table says', () => {
    const flock = new DuckFlock(images);
    const swimmers = flock.ducks.slice(7, 10).map((d) => inspect(d));
    const walkers = flock.ducks.slice(10).map((d) => inspect(d));
    swimmers.forEach((s, i) => {
      expect({ x: s.x, y: s.y }).toEqual({ x: SWIMMING_DUCKS[i]!.x, y: SWIMMING_DUCKS[i]!.y });
    });
    walkers.forEach((w, i) => {
      expect({ x: w.x, y: w.y }).toEqual({ x: WALKING_DUCKS[i]!.x, y: WALKING_DUCKS[i]!.y });
    });
  });

  it('gives every duck a usable depth, with flyers in front of all scenery', () => {
    const flock = new DuckFlock(images);
    for (const duck of flock.ducks) expect(Number.isFinite(duck.depthY)).toBe(true);
    for (const duck of flock.ducks.slice(0, 7)) expect(duck.depthY).toBeGreaterThan(WORLD_HEIGHT);
  });

  it('depth-sorts swimmers and walkers by where their feet are', () => {
    const flock = new DuckFlock(images);
    const walker = flock.ducks[10]!;
    const before = walker.depthY;
    expect(before).toBe(WALKING_DUCKS[0]!.y);
    for (let i = 0; i < 600 && walker.depthY === before; i++) walker.update(1 / 30);
    expect(walker.depthY).not.toBe(before);
  });
});

describe('drawing', () => {
  it('only ever draws on whole pixels, mirroring being the only transform', () => {
    const flock = new DuckFlock(images);
    // Odd step sizes, so positions and the flying bob land on fractions.
    for (let step = 0; step < 300; step++) {
      for (const duck of flock.ducks) {
        duck.update(0.0173);
        const calls = drawOnce(duck);
        const [tx, ty] = find(calls, 'translate')[0]!.args as number[];
        expect(Number.isInteger(tx) && Number.isInteger(ty), `${tx},${ty}`).toBe(true);
        const [, , , , , dx, dy] = find(calls, 'drawImage')[0]!.args as number[];
        expect(Number.isInteger(dx) && Number.isInteger(dy)).toBe(true);
        for (const c of find(calls, 'scale')) expect(c.args).toEqual([-1, 1]);
        expect(find(calls, 'rotate')).toHaveLength(0);
        expect(find(calls, 'setTransform')).toHaveLength(0);
        expect(find(calls, 'transform')).toHaveLength(0);
      }
    }
  });

  it('mirrors flyers that fly left and not those that fly right', () => {
    const flock = new DuckFlock(images);
    FLYING_DUCKS.forEach((placement, i) => {
      const duck = flock.ducks[i]!;
      expect(duck).toBeInstanceOf(FlyingDuck);
      expect(inspect(duck).mirrored).toBe(placement.dir < 0);
    });
  });

  it('mirrors swimmers and walkers whenever they move left', () => {
    const flock = new DuckFlock(images);
    for (const duck of flock.ducks.slice(7)) {
      let last = inspect(duck).x;
      let moves = 0;
      for (let step = 0; step < 900; step++) {
        duck.update(1 / 30);
        const now = inspect(duck);
        if (now.x !== last) {
          moves++;
          expect(now.mirrored, `step ${step}: ${last} -> ${now.x}`).toBe(now.x < last);
        }
        last = now.x;
      }
      expect(moves).toBeGreaterThan(20);
    }
  });

  it('shows walkers walking while they move and standing when they rest', () => {
    const flock = new DuckFlock(images);
    const walker = flock.ducks[10]!;
    const seen = new Set<string | undefined>();
    for (let step = 0; step < 900; step++) {
      walker.update(1 / 30);
      seen.add(inspect(walker).animation);
    }
    expect(seen).toEqual(new Set(['walk', 'idle']));
  });
});

describe('adding ducks by click', () => {
  it('adds a flyer in the sky, a swimmer on the lake and a walker on land', () => {
    const flock = new DuckFlock(images);
    const flyer = flock.spawnAt(240, 60)!;
    const swimmer = flock.spawnAt(312, 200)!;
    const walker = flock.spawnAt(75, 225)!;
    expect(flyer).toBeInstanceOf(FlyingDuck);
    expect(inspect(flyer).animation).toBe('fly');
    expect(inspect(swimmer).animation).toBe('swim');
    expect(inspect(walker).animation).toBe('idle');
    expect(flock.ducks).toHaveLength(15);
    expect(flock.ducks.slice(12)).toEqual([flyer, swimmer, walker]);
  });

  it('starts each new duck at the clicked spot', () => {
    const flock = new DuckFlock(images);
    const swimmer = inspect(flock.spawnAt(312, 200)!);
    const walker = inspect(flock.spawnAt(75, 225)!);
    expect([swimmer.x, swimmer.y]).toEqual([312, 200]);
    expect([walker.x, walker.y]).toEqual([75, 225]);
    expect(isInLake({ x: swimmer.x, y: swimmer.y })).toBe(true);
    expect(isOnLand({ x: walker.x, y: walker.y })).toBe(true);
  });

  it('adds nothing off the stage, in the horizon gap or on the shore', () => {
    const flock = new DuckFlock(images);
    for (const [x, y] of [
      [-5, 60],
      [240, 145],
      [468, 300],
    ] as const) {
      expect(flock.spawnAt(x, y)).toBeNull();
    }
    expect(flock.ducks).toHaveLength(12);
  });

  it('adds a flyer exactly where clicked, even at the top edge where it is cut off', () => {
    const flock = new DuckFlock(images);
    for (const [x, y] of [
      [240, 0],
      [0, 0],
      [479, 0],
      [0, 60],
      [479, 60],
      [240, 5],
      [240, 135],
    ] as const) {
      const duck = flock.spawnAt(x, y)!;
      expect(duck, `${x},${y}`).not.toBeNull();
      const drawn = inspect(duck);
      expect([drawn.x, drawn.y], `${x},${y}`).toEqual([x, y]);
      for (let i = 0; i < 600; i++) duck.update(1 / 30);
      const later = inspect(duck);
      if (later.x >= 0 && later.x <= 480) expect(isInSky({ x: later.x, y: later.y })).toBe(true);
    }
  });

  it('adds a walker exactly where clicked at the left, right and bottom edges', () => {
    const flock = new DuckFlock(images);
    for (const [x, y] of [
      [0, 225],
      [2, 225],
      [479, 240],
      [75, 269],
      [0, 269],
      [479, 269],
    ] as const) {
      const duck = flock.spawnAt(x, y)!;
      expect(duck, `${x},${y}`).not.toBeNull();
      const drawn = inspect(duck);
      expect([drawn.x, drawn.y], `${x},${y}`).toEqual([x, y]);
      expect(drawn.animation).toBe('idle');
      let walked = false;
      for (let i = 0; i < 1200; i++) {
        duck.update(1 / 30);
        const now = inspect(duck);
        expect(isOnLand({ x: now.x, y: now.y }), `${x},${y} step ${i}`).toBe(true);
        if (now.animation === 'walk') walked = true;
      }
      expect(walked, `${x},${y} should start walking`).toBe(true);
    }
  });

  it('gives every new duck a usable depth and keeps it updating and drawing', () => {
    const flock = new DuckFlock(images);
    const ducks = [flock.spawnAt(240, 60)!, flock.spawnAt(312, 200)!, flock.spawnAt(75, 225)!];
    for (const duck of ducks) {
      expect(Number.isFinite(duck.depthY)).toBe(true);
      for (let i = 0; i < 120; i++) duck.update(1 / 60);
      expect(() => drawOnce(duck)).not.toThrow();
    }
  });

  it('behaves the same way for the same sequence of clicks', () => {
    const run = () => {
      const flock = new DuckFlock(images);
      const clicks = [
        [240, 60],
        [312, 200],
        [75, 225],
        [100, 40],
      ] as const;
      const ducks = clicks.map(([x, y]) => flock.spawnAt(x, y)!);
      const trace: unknown[] = [];
      for (let step = 0; step < 200; step++) {
        for (const duck of ducks) {
          duck.update(1 / 30);
          const { x, y, mirrored, animation } = inspect(duck);
          trace.push([x, y, mirrored, animation]);
        }
      }
      return trace;
    };
    expect(run()).toEqual(run());
  });
});
