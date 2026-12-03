import { distanceToPolygonEdge, type Vec2 } from '../engine/geometry';
import { randomBetween } from '../engine/random';
import { drawSpriteFrame, frameAt } from '../engine/sprite';
import { DUCK_ANIMATIONS, type DuckAnimationName } from '../generated/assets';
import {
  LAKE,
  SKY_FLIGHT_MAX_Y,
  SKY_FLIGHT_MIN_Y,
  WORLD_WIDTH,
  isInLake,
  isOnLand,
  randomLakePoint,
  randomLandPoint,
  type DuckMode,
} from './layout';
import type { Drawable, DuckImages } from './types';

/** Pixels per second. */
const WALK_SPEED = 14;
const SWIM_SPEED = 10;
const FLY_SPEED = 46;
const CLIMB_SPEED = 36;
const LAND_SPEED = 34;

/** How far past the screen edge a duck goes before it counts as gone. */
const EXIT_MARGIN = 20;
/** A duck heading for a landing spot starts descending this far (in x) from it. */
const LAND_RUN = 70;
/** Chance that a rested walking or swimming duck takes off instead of wandering on. */
const TAKEOFF_CHANCE = 0.22;

type Phase = 'wander' | 'idle' | 'takeoff' | 'cruise' | 'away' | 'landing';
type Medium = 'land' | 'water';

interface Landing {
  point: Vec2;
  medium: Medium;
}

export interface DuckStart {
  mode: DuckMode;
  x: number;
  y: number;
}

/**
 * One duck. It walks on the meadow, swims in the lake, rests now and then, and
 * sometimes takes off, flies off screen, comes back from a random side and
 * lands again. Positions are kept as floats and rounded when drawn.
 */
export class Duck implements Drawable {
  x: number;
  y: number;

  private phase: Phase;
  private medium: Medium;
  private facing: 1 | -1;
  private vx = 0;
  private timer = 0;
  private target: Vec2 | null = null;
  private landing: Landing | null = null;
  private cruiseY: number;
  private clock = 0;
  private readonly bobPhase: number;

  constructor(
    private readonly images: DuckImages,
    private readonly random: () => number,
    start: DuckStart,
  ) {
    this.x = start.x;
    this.y = start.y;
    this.medium = start.mode === 'swim' ? 'water' : 'land';
    this.facing = random() < 0.5 ? 1 : -1;
    this.bobPhase = random() * Math.PI * 2;
    this.cruiseY = start.y;
    this.clock = random() * 2;
    if (start.mode === 'fly') {
      this.phase = 'cruise';
      this.vx = this.facing * FLY_SPEED;
    } else {
      this.phase = 'wander';
    }
  }

  get depthY(): number {
    return this.y;
  }

  get mode(): DuckMode {
    if (this.phase === 'takeoff' || this.phase === 'cruise' || this.phase === 'away') return 'fly';
    if (this.phase === 'landing') return 'fly';
    return this.medium === 'water' ? 'swim' : 'walk';
  }

  get currentPhase(): Phase {
    return this.phase;
  }

  /** True while the duck is in open sky (not climbing or descending, not off screen). */
  get isCruising(): boolean {
    return this.phase === 'cruise';
  }

  get isOffScreen(): boolean {
    return this.phase === 'away';
  }

  /** Makes a walking or swimming duck take off now. */
  startTakeoff(): void {
    if (this.phase !== 'wander' && this.phase !== 'idle') return;
    this.facing = this.random() < 0.5 ? 1 : -1;
    this.cruiseY = randomBetween(this.random, SKY_FLIGHT_MIN_Y + 4, SKY_FLIGHT_MAX_Y - 10);
    this.phase = 'takeoff';
    this.target = null;
  }

  update(dt: number): void {
    this.clock += dt;
    switch (this.phase) {
      case 'wander':
        this.wander(dt);
        break;
      case 'idle':
        this.timer -= dt;
        if (this.timer <= 0) {
          if (this.random() < TAKEOFF_CHANCE) this.startTakeoff();
          else this.phase = 'wander';
        }
        break;
      case 'takeoff':
        this.takeoff(dt);
        break;
      case 'cruise':
        this.cruise(dt);
        break;
      case 'away':
        this.timer -= dt;
        if (this.timer <= 0) this.reenter();
        break;
      case 'landing':
        this.land(dt);
        break;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (this.phase === 'away') return;
    const name = this.animation();
    const anim = DUCK_ANIMATIONS[name];
    const bob = this.phase === 'cruise' ? Math.round(Math.sin(this.clock * 3 + this.bobPhase)) : 0;
    drawSpriteFrame(ctx, this.images[name], anim, frameAt(anim, this.clock), this.x, this.y + bob, {
      flip: this.facing < 0,
    });
  }

  private animation(): DuckAnimationName {
    switch (this.phase) {
      case 'wander':
        return this.medium === 'water' ? 'swim' : 'walk';
      case 'idle':
        return this.medium === 'water' ? 'swim' : 'idle';
      default:
        return 'fly';
    }
  }

  private spotIsValid(p: Vec2): boolean {
    return this.medium === 'water'
      ? isInLake(p) && distanceToPolygonEdge(p, LAKE) > 3
      : isOnLand(p);
  }

  private pickTarget(): Vec2 | null {
    for (let i = 0; i < 12; i++) {
      const angle = this.random() * Math.PI * 2;
      const radius = randomBetween(this.random, 14, 48);
      // Squashed vertically: the meadow is seen from the side, so depth moves are shorter.
      const candidate = {
        x: this.x + Math.cos(angle) * radius,
        y: this.y + Math.sin(angle) * radius * 0.5,
      };
      const middle = { x: (this.x + candidate.x) / 2, y: (this.y + candidate.y) / 2 };
      if (this.spotIsValid(candidate) && this.spotIsValid(middle)) return candidate;
    }
    return null;
  }

  private rest(min: number, max: number): void {
    this.phase = 'idle';
    this.target = null;
    this.timer = randomBetween(this.random, min, max);
  }

  private wander(dt: number): void {
    this.target ??= this.pickTarget();
    if (!this.target) {
      this.rest(0.5, 1.5);
      return;
    }
    const speed = this.medium === 'water' ? SWIM_SPEED : WALK_SPEED;
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    if (dist <= step) {
      this.x = this.target.x;
      this.y = this.target.y;
      this.rest(1, 3.5);
      return;
    }
    const next = { x: this.x + (dx / dist) * step, y: this.y + (dy / dist) * step };
    if (!this.spotIsValid(next)) {
      this.rest(0.4, 1);
      return;
    }
    this.x = next.x;
    this.y = next.y;
    if (Math.abs(dx) > 0.01) this.facing = dx > 0 ? 1 : -1;
  }

  private takeoff(dt: number): void {
    this.x += this.facing * FLY_SPEED * 0.6 * dt;
    this.y -= CLIMB_SPEED * dt;
    if (this.y <= this.cruiseY) {
      this.y = this.cruiseY;
      this.vx = this.facing * FLY_SPEED;
      this.phase = 'cruise';
    }
    this.checkExit();
  }

  private cruise(dt: number): void {
    this.x += this.vx * dt;
    this.facing = this.vx > 0 ? 1 : -1;
    if (this.landing && Math.abs(this.landing.point.x - this.x) <= LAND_RUN) {
      this.phase = 'landing';
      return;
    }
    this.checkExit();
  }

  private checkExit(): void {
    const movingOut =
      this.x < -EXIT_MARGIN
        ? this.facing < 0
        : this.x > WORLD_WIDTH + EXIT_MARGIN && this.facing > 0;
    if (!movingOut) return;
    this.phase = 'away';
    this.landing = null;
    this.timer = randomBetween(this.random, 1.5, 4);
  }

  private reenter(): void {
    const fromLeft = this.random() < 0.5;
    this.facing = fromLeft ? 1 : -1;
    this.vx = this.facing * FLY_SPEED;
    this.x = fromLeft ? -EXIT_MARGIN : WORLD_WIDTH + EXIT_MARGIN;
    this.y = randomBetween(this.random, SKY_FLIGHT_MIN_Y, SKY_FLIGHT_MAX_Y);
    this.cruiseY = this.y;
    const medium: Medium = this.random() < 0.5 ? 'land' : 'water';
    const point = medium === 'water' ? randomLakePoint(this.random) : randomLandPoint(this.random);
    this.landing = { point, medium };
    this.phase = 'cruise';
  }

  private land(dt: number): void {
    const landing = this.landing;
    if (!landing) {
      this.phase = 'cruise';
      return;
    }
    const dx = landing.point.x - this.x;
    const dy = landing.point.y - this.y;
    const dist = Math.hypot(dx, dy);
    const step = LAND_SPEED * dt;
    if (Math.abs(dx) > 0.01) this.facing = dx > 0 ? 1 : -1;
    if (dist <= step) {
      this.x = landing.point.x;
      this.y = landing.point.y;
      this.medium = landing.medium;
      this.landing = null;
      this.rest(1, 2.5);
      return;
    }
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
  }
}
