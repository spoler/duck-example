import './gallery.css';
import { loadImage } from './engine/assets';
import { drawSpriteFrame, frameAt } from './engine/sprite';
import {
  DUCK_ANIMATIONS,
  PROPS,
  type DuckAnimationName,
  type PropImage,
  type SpriteAnimation,
} from './generated/assets';
import { swayFrame } from './scene/props';

/** Whole-number zoom so pixels stay square. */
const ZOOM = 5;

interface Animated {
  draw(t: number): void;
}

function card(title: string, subtitle: string): { root: HTMLElement; body: HTMLElement } {
  const root = document.createElement('figure');
  root.className = 'card';
  const body = document.createElement('div');
  body.className = 'card-body';
  const caption = document.createElement('figcaption');
  const strong = document.createElement('strong');
  strong.textContent = title;
  const span = document.createElement('span');
  span.textContent = subtitle;
  caption.append(strong, span);
  root.append(body, caption);
  return { root, body };
}

function pixelCanvas(width: number, height: number, zoom: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width * zoom}px`;
  canvas.style.height = `${height * zoom}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not supported');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

async function buildAnimations(container: HTMLElement): Promise<Animated[]> {
  const out: Animated[] = [];
  for (const name of Object.keys(DUCK_ANIMATIONS) as DuckAnimationName[]) {
    const anim: SpriteAnimation = DUCK_ANIMATIONS[name];
    const image = await loadImage(anim.src);
    for (const flip of [false, true]) {
      const { root, body } = card(
        `${name}${flip ? ' (left)' : ''}`,
        `${anim.frames}f @ ${anim.fps}fps`,
      );
      const { canvas, ctx } = pixelCanvas(anim.frameWidth, anim.frameHeight, ZOOM);
      body.classList.add(name === 'swim' ? 'water' : name === 'fly' ? 'sky' : 'grass');
      body.append(canvas);
      container.append(root);
      // Keep the anchor at the same spot whichever way the duck faces.
      const x = flip ? anim.frameWidth - 1 - anim.anchorX : anim.anchorX;
      out.push({
        draw(t) {
          ctx.clearRect(0, 0, anim.frameWidth, anim.frameHeight);
          drawSpriteFrame(ctx, image, anim, frameAt(anim, t), x, anim.anchorY, { flip });
        },
      });
    }
  }
  return out;
}

async function buildProps(container: HTMLElement): Promise<Animated[]> {
  const out: Animated[] = [];
  for (const [name, info] of Object.entries(PROPS) as [string, PropImage][]) {
    const image = await loadImage(info.src);
    const zoom = Math.max(1, Math.min(ZOOM, Math.floor(200 / Math.max(info.width, info.height))));
    const { root, body } = card(
      name,
      `${info.width}×${info.height}${info.frames > 1 ? ` ×${info.frames}` : ''}`,
    );
    const { canvas, ctx } = pixelCanvas(info.width, info.height, zoom);
    body.append(canvas);
    container.append(root);
    out.push({
      draw(t) {
        const frame = info.sway
          ? swayFrame(info, Math.sin(t * 1.6))
          : Math.floor(t * 1.25) % info.frames;
        ctx.clearRect(0, 0, info.width, info.height);
        ctx.drawImage(
          image,
          frame * info.width,
          0,
          info.width,
          info.height,
          0,
          0,
          info.width,
          info.height,
        );
      },
    });
  }
  return out;
}

async function main(): Promise<void> {
  const anims = document.querySelector<HTMLElement>('#animations');
  const props = document.querySelector<HTMLElement>('#props');
  if (!anims || !props) return;
  const items = [...(await buildAnimations(anims)), ...(await buildProps(props))];
  const start = performance.now();
  const frame = (now: number) => {
    const t = (now - start) / 1000;
    for (const item of items) item.draw(t);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((error: unknown) => console.error(error));
