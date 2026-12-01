import { tracePolygon } from '../engine/geometry';
import { HORIZON_Y, LAKE, PROPS, WORLD_HEIGHT, WORLD_WIDTH, groundTopY } from './layout';
import { LilyPads, SceneryProp } from './props';
import { Clouds, drawSky, drawSun } from './sky';
import { buildTerrainLayer } from './terrain';
import type { Drawable, PropImages } from './types';
import { Water } from './water';

/**
 * The whole lake scene. Ducks (and other moving things) can be added later
 * through `addEntity`; they are depth sorted together with the scenery.
 */
export class Scene {
  private readonly clouds: Clouds;
  private readonly water = new Water();
  private readonly lilyPads: LilyPads;
  private readonly scenery: Drawable[];
  private readonly entities: Drawable[] = [];
  private terrain: HTMLCanvasElement | null = null;
  private terrainScale = 0;
  private time = 0;

  debug = false;
  fps = 0;

  constructor(private readonly images: PropImages) {
    this.clouds = new Clouds(images);
    this.lilyPads = new LilyPads(images);
    this.scenery = PROPS.map((p) => new SceneryProp(p, images[p.prop]));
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
    this.water.update(dt);
  }

  /** Draws the scene; `scale` is device pixels per world unit. */
  render(ctx: CanvasRenderingContext2D, scale: number): void {
    if (!this.terrain || this.terrainScale !== scale) {
      this.terrain = buildTerrainLayer(this.images, scale);
      this.terrainScale = scale;
    }
    const t = this.time;

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    drawSky(ctx);
    drawSun(ctx, t);
    this.clouds.draw(ctx, t);
    ctx.drawImage(this.terrain, 0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.water.draw(ctx, t);
    this.lilyPads.draw(ctx, t);

    const layer =
      this.entities.length === 0
        ? this.scenery
        : [...this.scenery, ...this.entities].sort((a, b) => a.depthY - b.depthY);
    for (const item of layer) item.draw(ctx, t);

    if (this.debug) this.drawDebug(ctx);
  }

  private drawDebug(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#ff3b6b';
    ctx.beginPath();
    tracePolygon(ctx, LAKE);
    ctx.stroke();
    ctx.strokeStyle = '#ffd400';
    ctx.beginPath();
    for (let x = 0; x <= WORLD_WIDTH; x += 10) {
      const y = groundTopY(x);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(12, 12, 250, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 18px ui-monospace, Menlo, monospace';
    ctx.fillText(`FPS ${this.fps.toFixed(0)}`, 24, 38);
    ctx.fillText(`horizon y=${HORIZON_Y}  (D: debug)`, 24, 66);
    ctx.restore();
  }
}
