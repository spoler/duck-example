# duck-example

A cartoon browser game where ducks walk, swim and fly around a lake.

This first step sets up the project and the stage: an animated lake scene (sky,
sun, drifting clouds, hills, a meadow, an animated lake with reeds and lily
pads) and a full set of duck sprite animations. The ducks themselves are not in
the scene yet.

Built with [Vite](https://vite.dev), TypeScript and the plain Canvas 2D API.
There is no game engine.

## Getting started

Requirements: Node.js 20.19+ or 22.12+ (see `.nvmrc`).

```bash
npm install
npm run dev
```

Then open http://localhost:5173. The asset gallery, with every duck animation
playing, is at http://localhost:5173/gallery.html.

Press **D** in the game to toggle the debug overlay. It shows the FPS, the lake
outline and the ground line.

## Scripts

| Command           | What it does                                                  |
| ----------------- | ------------------------------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload                          |
| `npm run build`   | Type-check and build to `dist/`                               |
| `npm run preview` | Serve the production build locally                            |
| `npm run assets`  | Regenerate all sprites and props from the procedural art      |
| `npm test`        | Run unit tests (Vitest)                                       |
| `npm run lint`    | ESLint                                                        |
| `npm run format`  | Prettier                                                      |
| `npm run check`   | Typecheck, lint, format check, tests and build (CI runs this) |

## How it fits together

```
scripts/
  art/duck.mjs          procedural cartoon mallard + pose for every animation frame
  art/scene.mjs         clouds, hills, trees, bushes, rocks, reeds, grass, flowers, lily pads
  generate-assets.mjs   renders the art to PNG (via resvg) and writes the manifest
public/assets/          generated PNGs (committed, so the game runs without generating)
src/
  generated/assets.ts   generated manifest: sizes, anchors, frame counts, fps
  engine/               loop, viewport fitting, image loading, sprite drawing, geometry
  scene/layout.ts       world layout + queries: isInLake / isOnLand / isInSky
  scene/                sky + sun + clouds, cached terrain, animated water, swaying props
  main.ts               game entry
  gallery.ts            asset gallery page
```

### World and coordinates

The world is a fixed 1920×1080 stage, scaled to fit the window (letterboxed)
and rendered at up to 2× device pixel ratio. Everything uses world units.

- **Sky**: above `groundTopY(x)` (around y = 600). `isInSky(p)` returns whether a point is in it.
- **Lake**: `LAKE` polygon. Test points with `isInLake(p)`.
- **Land**: `isOnLand(p)` is true for the meadow, excluding the water and sandy shore.

Things further down the screen are nearer the viewer. `depthScale(y)` gives the
perspective scale. The scene draws props in a depth-sorted layer, and future
entities (ducks) join that layer through `scene.addEntity(drawable)`.

### Duck animations

The duck animations are horizontal sprite sheets in `public/assets/duck/`. Each
frame is 256×256 px and covers 128×128 world units. The sprites face right.

| Animation | Frames | FPS | Anchor (the point placed at the duck's position)    |
| --------- | ------ | --- | --------------------------------------------------- |
| `idle`    | 6      | 5   | feet on the ground                                  |
| `walk`    | 8      | 12  | feet on the ground                                  |
| `swim`    | 6      | 8   | waterline (the underwater part is semi-transparent) |
| `fly`     | 8      | 14  | body centre                                         |

Use `drawSpriteFrame(ctx, image, DUCK_ANIMATIONS.walk, frameAt(anim, t), x, y, { flip })`
from `src/engine/sprite.ts`. It keeps the anchor in place when you flip the
sprite to face left.

### Changing the art

All the art is code. Edit `scripts/art/*.mjs`, then run `npm run assets` and
commit the regenerated PNGs together with `src/generated/assets.ts`.
