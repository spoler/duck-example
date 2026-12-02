---
caliber: 1
key: flying-ducks-in-the-sky
kind: brief
title: Ducks that fly, swim and walk
status: draft
version: 2
revision: 3
parent: null
type: Brief
description: Seven flying, three swimming and two walking ducks live in the pond scene, and clicking adds a duck of the kind that fits where you click.
resource: "https://app.caliberhq.io/projects/duck-pond-2/define/flying-ducks-in-the-sky"
tags: []
---

# Ducks that fly, swim and walk

## Goal
Bring the pond to life with ducks in all three places: the sky, the lake and the meadow.

- **Flying:** seven ducks fly across the sky above the pond. Each crosses the 480x270 stage at its own speed and altitude with a gentle bob, faces the way it is travelling, and re-enters from the opposite side after it leaves the stage (the same wrap-around the clouds use).
- **Swimming:** three ducks paddle around the lake and stay in the water.
- **Walking:** two ducks wander around the meadow and stay on dry land.
- **Click to add:** clicking the screen adds a new duck of the kind that fits where you clicked: a click in the sky adds a flying duck, a click on the lake a swimming duck, and a click on dry land a walking duck. A click anywhere else (over the shore band, the footpath edge or the horizon gap) adds nothing. There is no limit on the number of ducks.

This uses the `fly`, `swim` and `walk` animations that already exist in `DUCK_ANIMATIONS` (4 frames each; `fly` is 10 fps, 32x32, anchor 16,22). No new art is needed. Ducks taking off from or landing on the lake are out of scope and will be a separate brief.

Approach, following the project conventions:
- Each duck kind (`FlyingDuck`, `SwimmingDuck`, `WalkingDuck`) implements `Drawable` (`src/scene/types.ts`) and is added with `scene.addEntity`. They draw with `drawSpriteFrame` and `frameAt` from `src/engine`, and each uses its own animation's anchor (body centre when flying, waterline when swimming, feet when walking).
- The starting flock (kind, start position, speed, direction, phase) is a fixed table in `src/scene/layout.ts`, next to `CLOUDS`, so the scene is identical on every reload.
- A small flock object owned by `Scene` (as `Clouds` is) advances every duck each tick and owns spawning and removal. `Drawable` has no update step today, so ducks that need one are updated through this object.
- Movement is split into pure functions (a flight path for flyers; a pick-next-target and step routine for swimmers and walkers) so they can be unit tested without a canvas. Swimmers choose targets inside the lake away from the shore band, walkers choose targets that satisfy `isOnLand`, and both turn to face where they are heading.
- Clicks are turned into world coordinates in `main.ts` from the canvas's on-screen rectangle (the stage is scaled up by a whole number in CSS), rounded to whole pixels, and passed to `Scene` to decide which kind of duck to add using `isInSky`, `isInLake` and `isOnLand` from `src/scene/layout.ts`.
- Spawned ducks use a seeded random generator (`createRandom`) that advances once per spawn, so a given sequence of clicks behaves the same way each time.
- The duck sprite sheets are loaded in `main.ts` with `loadImages(DUCK_ANIMATIONS)` and handed to `Scene`.

## Constraints
- World stays a native 480x270 stage. Never draw at fractional positions and never scale or rotate sprites; positions are rounded to whole pixels and the flying bob moves in whole pixels.
- Sprites face right and are mirrored with `{ flip: true }` when the duck moves left.
- A flying duck's anchor stays inside `isInSky` for its whole flight (passing in front of the sun and clouds is allowed). A swimming duck's anchor is always inside the lake and clear of the shore band. A walking duck's anchor always satisfies `isOnLand`. No duck is ever drawn in the wrong place for its kind.
- Walking and swimming ducks join the depth-sorted layer by `depthY` (their base y) so they draw behind or in front of scenery correctly; flying ducks draw in the same layer using their own y.
- Do not hand-edit `public/assets/**` or `src/generated/assets.ts`; no art changes, so `npm run assets` is not needed.
- With no ducks, rendering is unchanged, and the existing no-entities fast path keeps working. Existing behaviour of the sky, clouds, sun, water, terrain and debug overlay (the `D` key) does not change.
- A backgrounded tab must not make the ducks jump (the loop already caps `dt`; do not bypass it).
- There is deliberately no cap on clicked ducks. The cost of drawing and depth-sorting grows with the number of ducks, so frame rate may drop after very many clicks; this is accepted for now and can be revisited if it becomes a problem.

## Success checks
- **AC-1** On load, seven ducks are flying in the sky, three are swimming in the lake and two are walking in the meadow, each animating with its own animation's frames at that animation's fps.
- **AC-2** Every duck is drawn at whole-pixel positions through `drawSpriteFrame`; no scaling or rotation is used, including during the bob.
- **AC-3** For every flying duck, over a full crossing and wrap cycle, the anchor point satisfies `isInSky` while the duck is on the stage (verified by a unit test that samples the path).
- **AC-4** Over a long simulated run, every swimming duck stays in the lake clear of the shore band and every walking duck stays on land (verified by unit tests that step the movement many times).
- **AC-5** A duck moving right is drawn unflipped and a duck moving left is drawn with `flip: true`, for all three kinds.
- **AC-6** A flying duck that leaves one side of the stage re-enters from the opposite side only after it is fully off-screen, so it never pops in or out visibly.
- **AC-7** The seven flying ducks differ in speed, altitude and bob phase, and at least one flies in each direction; the starting flock and each duck's position at a given time are deterministic across reloads.
- **AC-8** Clicking in open sky adds a flying duck, clicking in the lake adds a swimming duck, and clicking on dry land adds a walking duck, each at the clicked point; clicking anywhere else adds nothing. Click-to-world conversion is correct at different whole-number scales (verified by a unit test of the conversion).
- **AC-9** Each duck kind implements `Drawable`, is added via `scene.addEntity` and can be removed cleanly via `scene.removeEntity`; a `Scene` with no ducks renders as before.
- **AC-10** `npm run check` passes (typecheck, lint, prettier, vitest, build), including the new unit tests above.
- **AC-11** Checked in the running app: all three kinds move smoothly with no console errors, clicking in sky, lake and land each adds the right duck, and nothing flies over the ground, swims on land or walks on water.

## Rollout
1. Add the starting-flock table to `src/scene/layout.ts` and the pure movement functions (flight path, target picking and stepping) with unit tests.
2. Add `FlyingDuck`, `SwimmingDuck` and `WalkingDuck` and the flock object in `src/scene/`, and wire them into `Scene`.
3. Load `DUCK_ANIMATIONS` images in `main.ts` and pass them to `Scene`.
4. Add the click handler in `main.ts` (with the tested click-to-world conversion) that asks `Scene` to spawn the right kind of duck.
5. Run `npm run check`, then look at the dev server in the browser to confirm AC-11.
6. Ship in one commit/PR, or two if it is easier to review (flyers first, then walkers, swimmers and clicking). No feature flag is needed: this is a static, client-only game with no data or API changes.

## Rollback
Revert the commit (or commits). The change adds files and wires them in through `main.ts` and `Scene`, with no schema, data or generated-asset changes, so a plain revert restores the previous scene.
