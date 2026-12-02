import { LAKE, PROPS, WORLD_WIDTH, groundTopY } from './layout';
import { LilyPads, SceneryProp } from './props';
import { Clouds, buildSkyLayer, drawSun } from './sky';
import { buildTerrainLayer } from './terrain';
import { DuckFlock } from './ducks';
import type { Drawable, DuckImages, PropImages } from './types';
import { Water } from './water';

/**
 * The whole lake scene, drawn at the native 480x270 resolution. Ducks (and
 * other moving things) are added through `addEntity`; they are depth sorted
 * together with the scenery.
 */
export class Scene {
  private readonly sky = buildSkyLayer();
  private readonly terrain: HTMLCanvasElement;
  private readonly clouds: Clouds;
  private readonly water = new Water();
  private readonly lilyPads: LilyPads;
  private readonly scenery: Drawable[];
  private readonly entities: Drawable[] = [];
  private readonly ducks: DuckFlock;
  private time = 0;

  debug = false;

  constructor(
    private readonly images: PropImages,
    duckImages: DuckImages,
  ) {
    this.terrain = buildTerrainLayer(images);
    this.clouds = new Clouds(images);
    this.lilyPads = new LilyPads(images);
    this.scenery = PROPS.map((p) => new SceneryProp(p, images[p.prop]));
    this.ducks = new DuckFlock(duckImages);
    for (const duck of this.ducks.ducks) this.addEntity(duck);
  }

  /** Adds the duck that fits the point (flying in the sky, swimming on the lake, walking on land). */
  spawnDuckAt(x: number, y: number): boolean {
    const duck = this.ducks.spawnAt(x, y);
    if (duck) this.addEntity(duck);
    return duck !== null;
  }

  addEntity(entity: Drawable): void {
    this.entities.push(entity);
  }

  removeEntity(entity: Drawable): void {
    const i = this.entities.indexOf(entity);
    if (i >= 0) this.entities.splice(i, 1);
  }

  update(dt: number, time: number): void {
    this.time = time;
    this.clouds.update(dt);
    this.water.update(dt, time);
    this.ducks.update(dt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const t = this.time;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;

    ctx.drawImage(this.sky, 0, 0);
    drawSun(ctx, this.images, t);
    this.clouds.draw(ctx);
    ctx.drawImage(this.terrain, 0, 0);
    this.water.draw(ctx);
    this.lilyPads.draw(ctx, t);

    const layer =
      this.entities.length === 0
        ? this.scenery
        : [...this.scenery, ...this.entities].sort((a, b) => a.depthY - b.depthY);
    for (const item of layer) item.draw(ctx, t);

    if (this.debug) drawDebug(ctx);
  }
}

function drawDebug(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#ff3b6b';
  for (let i = 0; i < LAKE.length; i += 2) {
    const p = LAKE[i]!;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  ctx.fillStyle = '#ffd400';
  for (let x = 0; x < WORLD_WIDTH; x += 2) ctx.fillRect(x, groundTopY(x) - 10, 1, 1);
}
