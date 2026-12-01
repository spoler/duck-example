# duck-example

Cartoon browser game (Vite + TypeScript + Canvas 2D, no engine). Ducks will walk, swim and fly around a lake.

- Run `npm run check` before committing (typecheck, lint, prettier, vitest, build).
- Art is procedural: edit `scripts/art/*.mjs`, then run `npm run assets`. Never hand-edit `public/assets/**` or `src/generated/assets.ts`.
- World is a fixed 1920x1080 stage. Use `isInLake` / `isOnLand` / `isInSky` and `depthScale` from `src/scene/layout.ts` for gameplay placement.
- Moving things implement `Drawable` (`src/scene/types.ts`) and are added with `scene.addEntity`. They are depth sorted by `depthY`.
- Draw duck frames with `drawSpriteFrame` (`src/engine/sprite.ts`). Sprites face right, flip with `{ flip: true }`.
- Container runtime, if ever needed: do not use Docker Desktop (use Rancher Desktop or Podman).
