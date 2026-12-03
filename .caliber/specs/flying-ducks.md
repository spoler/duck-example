---
caliber: 1
key: flying-ducks
kind: brief
title: Flying ducks
status: draft
version: 2
revision: 2
parent: null
type: Brief
description: Ducks that walk on land, swim in the lake and fly across the sky; a click spawns a new duck where it lands.
resource: "https://app.caliberhq.io/projects/duck-pond-3/define/flying-ducks"
tags: []
---

# Flying ducks

## Goal
Add ducks to the pond scene that move in all three ways the art supports: they **walk** on the land, **swim** in the lake and **fly** across the sky. A small flock of 3 to 5 ducks is there from the start, and **clicking** the stage adds a new duck at the click position. This is the first moving duck in the scene; it uses the existing generated animations `DUCK_ANIMATIONS.idle`, `walk`, `swim` and `fly`, which are not used yet.

Behaviour:
- Each duck is in one mode at a time: **walk** (on land), **swim** (in the lake) or **fly** (in the sky), with short **idle** pauses while on land or water.
- Walking and swimming ducks wander: they pick a nearby target in the same medium, move to it, idle for a moment and pick another. They stay inside their medium.
- From time to time a walking or swimming duck takes off and flies. A flying duck crosses the stage horizontally and may leave the frame; after a short random pause it re-enters from a random side at a new height, then lands at a random valid spot on land or in the lake and goes back to walking or swimming.
- Click to spawn: a click on the stage adds one duck at that point. The mode follows where the click lands: sky gives a flying duck, land a walking duck and the lake a swimming duck. A click on a spot that is none of these (for example the shore band or the treeline) is ignored. The total number of ducks is capped (default 24); at the cap a click does nothing.
- The initial flock (default 4, range 3 to 5) is spread over land, lake and sky.

Approach:
- Add a `Duck` entity in `src/scene/` that implements `Drawable` (`src/scene/types.ts`) and is registered with `scene.addEntity`, so it is depth sorted by `depthY` with the scenery.
- Draw frames with `drawSpriteFrame` (`src/engine/sprite.ts`) and `frameAt`. Sprites face right; flip when moving left. Each animation has its own anchor (feet, waterline, body centre), so the duck is placed by that anchor.
- Placement and movement limits come from `isOnLand`, `isInLake` and `isInSky` (`src/scene/layout.ts`). A flying duck may be outside `0 <= x <= WORLD_WIDTH` only while entering or leaving the frame.
- Click positions are converted from CSS pixels to world coordinates using the viewport scale (`src/engine/viewport.ts`) and rounded to whole pixels.
- Randomness (targets, pauses, take-off timing, spawn side and height) uses `createRandom` (`src/engine/random.ts`) with a fixed seed, so behaviour is reproducible in tests. Counts and timings are named constants in `src/scene/layout.ts`.
- State machine, movement and click-to-mode logic are pure and independent of the canvas, so they can be unit tested with vitest.

## Constraints
- World stays a native 480x270 stage. Draw only at whole pixel positions (round before drawing); never scale sprites.
- No new art. Do not hand-edit `public/assets/**` or `src/generated/assets.ts`. If a sprite change is ever needed, edit `scripts/pixel/*.mjs` and run `npm run assets`.
- Existing scenery, clouds, water and lily pad behaviour and draw order are unchanged.
- Movement uses the `dt` passed from the loop; speeds are in pixels per second and independent of frame rate.
- The debug toggle (`D`) and its FPS panel keep working; a click must not toggle or break anything else.
- No new runtime dependencies.
- `npm run check` (typecheck, lint, prettier, vitest, build) passes.

## Success checks
- **AC-1** On load, 3 to 5 ducks are visible, spread across land, lake and sky, each playing the animation for its mode (walk, swim or fly; idle while paused).
- **AC-2** A duck moving right faces right and a duck moving left is flipped to face left, in every mode.
- **AC-3** Every duck is drawn at whole pixel coordinates, with no fractional positions and no scaling.
- **AC-4** A walking duck is always `isOnLand`, a swimming duck is always `isInLake`, and a flying duck inside the frame is always `isInSky`. No duck walks on water, swims on land or flies through trees or ground.
- **AC-5** A flying duck that leaves the frame is not drawn, waits a random pause, re-enters from a random side at a new height, then lands at a valid spot and walks or swims again.
- **AC-6** Walking and swimming ducks wander and idle on their own and, now and then, take off and fly.
- **AC-7** Clicking the stage adds exactly one duck at the click position in the mode that matches where the click landed (sky flies, land walks, lake swims); a click on any other spot adds nothing.
- **AC-8** The total number of ducks never exceeds the cap; at the cap, clicking adds nothing and nothing errors.
- **AC-9** Ducks draw in depth order with scenery (via `depthY`), never behind the sky or terrain layers.
- **AC-10** Click coordinates are correct at different window sizes and device pixel ratios (the click lands on the world pixel under the pointer).
- **AC-11** Unit tests cover the mode state machine, movement limits per medium, seeded respawn and landing, click-to-mode mapping and the cap.
- **AC-12** Movement is the same at different frame rates (same distance for the same elapsed time).
- **AC-13** `npm run check` passes, and the debug panel FPS stays close to the pre-change value with the capped number of ducks.

## Rollout
1. Implement the `Duck` entity, its mode logic and the constants, with unit tests.
2. Add the initial flock and the click handler (`Scene` or a small `Ducks` manager that owns the list and the cap).
3. Verify in the browser at `npm run dev` (AC-1 to AC-10, AC-13), then run `npm run check`.
4. Ship in one pull request. No flag is needed: this is a purely visual and interactive addition to a game that has no users yet.

## Rollback
Revert the pull request. The change adds new files, a registration in `Scene` and one click listener, and touches no generated assets, so a revert returns the scene to its current state.
