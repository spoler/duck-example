import './gallery.css';
import { loadImage } from './engine/assets';
import { drawSpriteFrame, frameAt } from './engine/sprite';
import {
  DUCK_ANIMATIONS,
  PROPS,
  type DuckAnimationName,
  type SpriteAnimation,
} from './generated/assets';

const PREVIEW_SCALE = 1.6;

interface Preview {
  anim: SpriteAnimation;
  image: HTMLImageElement;
  ctx: CanvasRenderingContext2D;
  flip: boolean;
}

function card(title: string, subtitle: string): { root: HTMLElement; body: HTMLElement } {
  const root = document.createElement('figure');
  root.className = 'card';
  const body = document.createElement('div');
  body.className = 'card-body';
  const caption = document.createElement('figcaption');
  caption.innerHTML = `<strong>${title}</strong><span>${subtitle}</span>`;
  root.append(body, caption);
  return { root, body };
}

async function buildAnimations(container: HTMLElement): Promise<Preview[]> {
  const previews: Preview[] = [];
  for (const name of Object.keys(DUCK_ANIMATIONS) as DuckAnimationName[]) {
    const anim: SpriteAnimation = DUCK_ANIMATIONS[name];
    const image = await loadImage(anim.src);
    for (const flip of [false, true]) {
      const { root, body } = card(
        `${name}${flip ? ' (facing left)' : ''}`,
        `${anim.frames} frames @ ${anim.fps} fps`,
      );
      const canvas = document.createElement('canvas');
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = anim.worldWidth * PREVIEW_SCALE * ratio;
      canvas.height = anim.worldHeight * PREVIEW_SCALE * ratio;
      canvas.style.width = `${anim.worldWidth * PREVIEW_SCALE}px`;
      canvas.style.height = `${anim.worldHeight * PREVIEW_SCALE}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.scale(ratio * PREVIEW_SCALE, ratio * PREVIEW_SCALE);
      body.classList.add(name === 'swim' ? 'water' : name === 'fly' ? 'sky' : 'grass');
      body.append(canvas);
      container.append(root);
      previews.push({ anim, image, ctx, flip });
    }
  }
  return previews;
}

async function buildProps(container: HTMLElement): Promise<void> {
  for (const [name, info] of Object.entries(PROPS)) {
    const image = await loadImage(info.src);
    const { root, body } = card(name, `${info.width}×${info.height}`);
    const img = document.createElement('img');
    img.src = image.src;
    img.alt = name;
    const max = 220;
    const k = Math.min(1, max / Math.max(info.width, info.height));
    img.style.width = `${info.width * k}px`;
    img.style.height = `${info.height * k}px`;
    body.append(img);
    container.append(root);
  }
}

function animate(previews: Preview[]): void {
  const start = performance.now();
  const frame = (now: number) => {
    const t = (now - start) / 1000;
    for (const { anim, image, ctx, flip } of previews) {
      ctx.clearRect(0, 0, anim.worldWidth, anim.worldHeight);
      // Keep the anchor at the same spot whichever way the duck faces.
      const x = flip ? anim.worldWidth - anim.anchorX : anim.anchorX;
      drawSpriteFrame(ctx, image, anim, frameAt(anim, t), x, anim.anchorY, { flip });
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

async function main(): Promise<void> {
  const anims = document.querySelector<HTMLElement>('#animations');
  const props = document.querySelector<HTMLElement>('#props');
  if (!anims || !props) return;
  const previews = await buildAnimations(anims);
  animate(previews);
  await buildProps(props);
}

main().catch((error: unknown) => console.error(error));
