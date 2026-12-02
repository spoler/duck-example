import { createRandom } from '../engine/random';
import { drawSpriteFrame, frameAt } from '../engine/sprite';
import { DUCK_ANIMATIONS } from '../generated/assets';
import {
  SWIM_REGION,
  WALK_REGION,
  createWanderer,
  duckKindAt,
  flightX,
  flightY,
  stepWanderer,
  type Region,
  type Wanderer,
} from './duckMotion';
import {
  FLYING_DUCKS,
  SWIMMING_DUCKS,
  WALKING_DUCKS,
  type FlyerPlacement,
  type WandererPlacement,
} from './layout';
import type { Drawable, DuckImages } from './types';

/** A duck is drawn like any scenery, and also needs to move each tick. */
export interface Duck extends Drawable {
  update(dt: number): void;
}

/** Flyers cross the sky above the treeline, so they always draw in front of the scenery. */
const FLYER_DEPTH_Y = 1000;

const SWIM_SPEED = 9;
const WALK_SPEED = 12;

export class FlyingDuck implements Duck {
  readonly depthY = FLYER_DEPTH_Y;
  private age = 0;

  constructor(
    private readonly images: DuckImages,
    private readonly placement: FlyerPlacement,
  ) {}

  update(dt: number): void {
    this.age += dt;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const p = this.placement;
    const anim = DUCK_ANIMATIONS.fly;
    drawSpriteFrame(
      ctx,
      this.images.fly,
      anim,
      frameAt(anim, this.age + p.phase),
      flightX(p, this.age),
      flightY(p, this.age),
      { flip: p.dir < 0 },
    );
  }
}

/** A duck that wanders inside a region, swimming on the lake or walking on the meadow. */
class WanderingDuck implements Duck {
  private readonly state: Wanderer;
  private readonly random: () => number;
  private age = 0;

  constructor(
    private readonly images: DuckImages,
    placement: WandererPlacement,
    private readonly region: Region,
    private readonly speed: number,
    private readonly swims: boolean,
  ) {
    this.state = createWanderer(placement.x, placement.y);
    this.random = createRandom(placement.seed);
    this.age = placement.seed * 0.37;
  }

  /** Feet (or waterline) position, which decides who draws in front. */
  get depthY(): number {
    return Math.round(this.state.y);
  }

  update(dt: number): void {
    this.age += dt;
    stepWanderer(this.state, dt, this.speed, this.region, this.random);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const s = this.state;
    // Swimmers keep paddling gently while they rest; walkers stand still.
    const name = this.swims ? 'swim' : s.moving ? 'walk' : 'idle';
    const anim = DUCK_ANIMATIONS[name];
    drawSpriteFrame(ctx, this.images[name], anim, frameAt(anim, this.age), s.x, s.y, {
      flip: s.facing < 0,
    });
  }
}

export const createSwimmingDuck = (images: DuckImages, placement: WandererPlacement): Duck =>
  new WanderingDuck(images, placement, SWIM_REGION, SWIM_SPEED, true);

export const createWalkingDuck = (images: DuckImages, placement: WandererPlacement): Duck =>
  new WanderingDuck(images, placement, WALK_REGION, WALK_SPEED, false);

/** The starting ducks, plus the ducks added by clicking. */
export class DuckFlock {
  readonly ducks: Duck[] = [];
  private readonly random = createRandom(20261203);

  constructor(private readonly images: DuckImages) {
    for (const p of FLYING_DUCKS) this.ducks.push(new FlyingDuck(images, p));
    for (const p of SWIMMING_DUCKS) this.ducks.push(createSwimmingDuck(images, p));
    for (const p of WALKING_DUCKS) this.ducks.push(createWalkingDuck(images, p));
  }

  update(dt: number): void {
    for (const duck of this.ducks) duck.update(dt);
  }

  /** Adds the duck that fits the point (sky, lake or meadow), or nothing. */
  spawnAt(x: number, y: number): Duck | null {
    const point = { x, y };
    const kind = duckKindAt(point);
    if (!kind) return null;
    const seed = Math.floor(this.random() * 1_000_000);
    let duck: Duck;
    if (kind === 'fly') {
      duck = new FlyingDuck(this.images, {
        x,
        y,
        speed: 12 + (seed % 21),
        dir: seed % 2 === 0 ? 1 : -1,
        phase: (seed % 628) / 100,
      });
    } else if (kind === 'swim') {
      duck = createSwimmingDuck(this.images, { x, y, seed });
    } else {
      duck = createWalkingDuck(this.images, { x, y, seed });
    }
    this.ducks.push(duck);
    return duck;
  }
}
