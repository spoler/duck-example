import './style.css';
import { loadImages } from './engine/assets';
import { startLoop } from './engine/loop';
import { fitViewport, type Viewport } from './engine/viewport';
import { PROPS } from './generated/assets';
import { WORLD_HEIGHT, WORLD_WIDTH } from './scene/layout';
import { Scene } from './scene/scene';

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#game');
  const stage = document.querySelector<HTMLElement>('#stage');
  const status = document.querySelector<HTMLElement>('#status');
  if (!canvas || !stage) throw new Error('Missing #stage / #game elements');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('2D canvas is not supported in this browser');

  const images = await loadImages(PROPS);
  const scene = new Scene(images);

  let viewport: Viewport = fitViewport(1, 1, WORLD_WIDTH, WORLD_HEIGHT, 1);
  const resize = () => {
    viewport = fitViewport(
      window.innerWidth,
      window.innerHeight,
      WORLD_WIDTH,
      WORLD_HEIGHT,
      window.devicePixelRatio,
    );
    stage.style.width = `${viewport.cssWidth}px`;
    stage.style.height = `${viewport.cssHeight}px`;
    canvas.width = viewport.pixelWidth;
    canvas.height = viewport.pixelHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'd' || e.key === 'D') scene.debug = !scene.debug;
  });

  let fpsTime = 0;
  let fpsFrames = 0;
  startLoop({
    update(dt, time) {
      scene.update(dt, time);
      fpsTime += dt;
      fpsFrames++;
      if (fpsTime >= 0.5) {
        scene.fps = fpsFrames / fpsTime;
        fpsTime = 0;
        fpsFrames = 0;
      }
    },
    render() {
      scene.render(ctx, viewport.scale);
    },
  });

  status?.remove();
  stage.classList.add('ready');

  if (import.meta.env.DEV) {
    // Handy for poking at the scene from the browser console while developing.
    Object.assign(window, { duckDebug: { scene, ctx, getViewport: () => viewport } });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  const status = document.querySelector<HTMLElement>('#status');
  if (status) {
    status.textContent = 'Something went wrong while loading the pond. Check the console.';
    status.classList.add('error');
  }
});
