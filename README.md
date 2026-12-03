# duck-example

A retro pixel-art browser game where ducks walk, swim and fly around a lake.

This first step sets up the project and the stage: an animated pixel-art lake
scene (dithered sky, sun, drifting clouds, hills, a meadow, a colour-cycling
lake with reeds and lily pads) and a full set of duck sprite animations. The
ducks themselves are not in the scene yet.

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
  pixel/bitmap.mjs      tiny pixel canvas: shapes, ASCII sprites, outlines, dithering
  pixel/palette.mjs     the limited retro palette every pixel comes from
  pixel/png.mjs         dependency-free PNG encoder
  pixel/duck.mjs        hand-drawn ASCII mallard and its idle/walk/swim/fly frames
  pixel/scene.mjs       sun, clouds, hills, trees, bushes, rocks, reeds, grass, flowers, lily pads
  generate-assets.mjs   writes the PNGs and the manifest
public/assets/          generated PNGs (committed, so the game runs without generating)
src/
  generated/assets.ts   generated manifest: sizes, anchors, frame counts, fps
  engine/               loop, integer viewport scaling, image loading, sprites, pixel helpers
  scene/layout.ts       world layout + queries: isInLake / isOnLand / isInSky
  scene/                dithered sky, pixel terrain, colour-cycling water, swaying props
  main.ts               game entry
  gallery.ts            asset gallery page
```

### Pixels and coordinates

The game renders at a native **480×270** resolution, and one world unit is one
art pixel. CSS then scales the canvas up by the largest whole number of device
pixels that fits the window (×8 on a 1920×1080 retina window) with
`image-rendering: pixelated`, so every pixel stays a crisp square. Nothing is
ever drawn at a fractional position or scale.

- **Sky**: above `groundTopY(x)` (around y = 150). `isInSky(p)` returns whether a point is in it.
- **Lake**: `LAKE` polygon. Test points with `isInLake(p)`.
- **Land**: `isOnLand(p)` is true for the meadow, excluding the water and sandy shore.

Things further down the screen are nearer the viewer. The scene draws props in
a depth-sorted layer, and future entities (ducks) join that layer through
`scene.addEntity(drawable)`. Pixel art is never scaled, so depth is shown with
bigger sprite variants nearer the bottom (see the grass tufts).

### Duck animations

The duck animations are horizontal sprite sheets in `public/assets/duck/`, with
32×32 frames. The sprites face right.

| Animation | Frames | FPS | Anchor (the pixel placed at the duck's position) |
| --------- | ------ | --- | ------------------------------------------------ |
| `idle`    | 4      | 4   | feet on the ground (includes a blink)            |
| `walk`    | 4      | 8   | feet on the ground                               |
| `swim`    | 4      | 5   | waterline (with a shimmering waterline and wake) |
| `fly`     | 4      | 10  | body centre                                      |

Use `drawSpriteFrame(ctx, image, DUCK_ANIMATIONS.walk, frameAt(anim, t), x, y, { flip })`
from `src/engine/sprite.ts`. It rounds to whole pixels and keeps the anchor in
place when you flip the sprite to face left.

### Changing the art

All the art is code. The duck is drawn as ASCII sprites in
`scripts/pixel/duck.mjs`, and the scenery is built from pixel primitives in
`scripts/pixel/scene.mjs`. Use only colours from `scripts/pixel/palette.mjs`.
Then run `npm run assets` and commit the regenerated PNGs together with
`src/generated/assets.ts`. Colours drawn at runtime (sky, ground, water) live in
`src/engine/colors.ts` and match the same palette.
