import type { Vec2 } from '../engine/geometry';
import { createRandom } from '../engine/random';
import { Duck } from './duck';
import {
  DUCK_INITIAL_COUNT,
  DUCK_MAX_COUNT,
  SKY_FLIGHT_MAX_Y,
  SKY_FLIGHT_MIN_Y,
  WORLD_WIDTH,
  duckSpawnPoint,
  randomLakePoint,
  randomLandPoint,
  type DuckMode,
} from './layout';
import type { Drawable, DuckImages } from './types';

const DUCK_SEED = 20261203;

interface EntityHost {
  addEntity(entity: Drawable): void;
}

/** Owns every duck: the starting flock, clicks that add more, and the cap. */
export class Ducks {
  private readonly ducks: Duck[] = [];
  private readonly random = createRandom(DUCK_SEED);

  constructor(
    private readonly images: DuckImages,
    private readonly host: EntityHost,
  ) {}

  get count(): number {
    return this.ducks.length;
  }

  get all(): readonly Duck[] {
    return this.ducks;
  }

  /** Adds the starting flock, cycling walk, swim and fly so every medium is used. */
  populate(count = DUCK_INITIAL_COUNT): void {
    const modes: DuckMode[] = ['walk', 'swim', 'fly'];
    for (let i = 0; i < count; i++) {
      const mode = modes[i % modes.length]!;
      const p =
        mode === 'swim'
          ? randomLakePoint(this.random)
          : mode === 'walk'
            ? randomLandPoint(this.random)
            : {
                x: this.random() * WORLD_WIDTH,
                y: SKY_FLIGHT_MIN_Y + this.random() * (SKY_FLIGHT_MAX_Y - SKY_FLIGHT_MIN_Y),
              };
      this.add(mode, p);
    }
  }

  /**
   * Adds a duck at `p` (whole world pixels) in the mode that fits the spot:
   * sky flies, meadow walks, lake swims. A spot that fits none of them (the
   * treeline or shore band) gets its duck at the nearest spot that does.
   * Returns null only when the cap is reached.
   */
  spawnAt(p: Vec2): Duck | null {
    if (this.ducks.length >= DUCK_MAX_COUNT) return null;
    const spawn = duckSpawnPoint(p);
    if (!spawn) return null;
    return this.add(spawn.mode, spawn.point);
  }

  update(dt: number): void {
    for (const duck of this.ducks) duck.update(dt);
  }

  private add(mode: DuckMode, p: Vec2): Duck {
    const seed = Math.floor(this.random() * 0xffffffff);
    const duck = new Duck(this.images, createRandom(seed), { mode, x: p.x, y: p.y });
    this.ducks.push(duck);
    this.host.addEntity(duck);
    return duck;
  }
}
