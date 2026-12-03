import './style.css';
import { loadImages } from './engine/assets';
import { startLoop } from './engine/loop';
import { clientToWorld, fitViewport } from './engine/viewport';
import { DUCK_ANIMATIONS, PROPS } from './generated/assets';
import { WORLD_HEIGHT, WORLD_WIDTH } from './scene/layout';
import { Ducks } from './scene/ducks';
import { Scene } from './scene/scene';

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>('#game');
  const stage = document.querySelector<HTMLElement>('#stage');
  const status = document.querySelector<HTMLElement>('#status');
  const debugPanel = document.querySelector<HTMLElement>('#debug');
  if (!canvas || !stage || !debugPanel) throw new Error('Missing #stage / #game / #debug elements');

  // The canvas is the native pixel stage; CSS scales it up with nearest neighbour.
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('2D canvas is not supported in this browser');
  ctx.imageSmoothingEnabled = false;

  const [images, duckImages] = await Promise.all([loadImages(PROPS), loadImages(DUCK_ANIMATIONS)]);
  const scene = new Scene(images);
  const ducks = new Ducks(duckImages, scene);
  ducks.populate();

  // A click adds a duck where it lands: sky flies, meadow walks, lake swims.
  canvas.addEventListener('pointerdown', (e) => {
    const p = clientToWorld(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      WORLD_WIDTH,
      WORLD_HEIGHT,
    );
    if (p) ducks.spawnAt(p);
  });

  const resize = () => {
    const vp = fitViewport(
      window.innerWidth,
      window.innerHeight,
      WORLD_WIDTH,
      WORLD_HEIGHT,
      window.devicePixelRatio,
    );
    stage.style.width = `${vp.cssWidth}px`;
    stage.style.height = `${vp.cssHeight}px`;
  };
  resize();
  window.addEventListener('resize', resize);
  // Moving the window to a screen with another pixel ratio needs a new whole-number scale.
  const watchRatio = () => {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
      'change',
      () => {
        resize();
        watchRatio();
      },
      { once: true },
    );
  };
  watchRatio();

  window.addEventListener('keydown', (e) => {
    if (e.key === 'd' || e.key === 'D') {
      scene.debug = !scene.debug;
      debugPanel.hidden = !scene.debug;
    }
  });

  let fpsTime = 0;
  let fpsFrames = 0;
  startLoop({
    update(dt, time) {
      ducks.update(dt);
      scene.update(dt, time);
      fpsTime += dt;
      fpsFrames++;
      if (fpsTime >= 0.5) {
        if (scene.debug) {
          debugPanel.textContent = `FPS ${(fpsFrames / fpsTime).toFixed(0)} · ${WORLD_WIDTH}×${WORLD_HEIGHT} · D: debug`;
        }
        fpsTime = 0;
        fpsFrames = 0;
      }
    },
    render() {
      scene.render(ctx);
    },
  });

  status?.remove();
  stage.classList.add('ready');

  if (import.meta.env.DEV) {
    // Handy for poking at the scene from the browser console while developing.
    Object.assign(window, { duckDebug: { scene, ctx, ducks } });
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
