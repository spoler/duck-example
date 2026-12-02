---
caliber: 1
key: test-plan-ducks-that-fly-swim-and-walk
kind: test_plan
title: "Test plan: ducks that fly, swim and walk"
status: draft
version: 1
revision: 1
parent: flying-ducks-in-the-sky
type: Test plan
description: "How the flying, swimming and walking ducks and click-to-add are tested: vitest unit tests plus a manual Chrome script."
resource: "https://app.caliberhq.io/projects/duck-pond-2/define/test-plan-ducks-that-fly-swim-and-walk"
tags: []
---

# Test plan: ducks that fly, swim and walk

## Scope
Tested: the seven flying, three swimming and two walking ducks that start in the scene, their movement and facing, and clicking the screen to add a duck. Covers the pure logic in `src/scene/duckMotion.ts`, the flock in `src/scene/ducks.ts`, `Scene.spawnDuckAt`, the click handler in `src/main.ts` and `clientToWorld` in `src/engine/viewport.ts`.

Not tested:
- Frame rate with very many clicked ducks. The brief accepts slowdown, and stress testing was ruled out for this plan.
- Browsers other than desktop Chrome, touch devices and windows smaller than the stage (the fractional scale). The click conversion maths for a fractional scale is covered by a unit test only.
- Keyboard or screen reader access: the scene is a canvas that responds to clicks only.
- Taking off and landing, which the brief leaves out.

Behaviour as built that the brief words slightly differently, and which these tests treat as expected:
- Flying ducks always draw in front of the scenery (so a low flyer is never hidden behind a treetop), rather than sorting by their own y.
- A clicked flyer's altitude is clamped to the sky band (y 28 to 130).
- A click at the lake's edge adds nothing, because swimmers keep a small margin from the sand.

## Covers
- flying-ducks-in-the-sky: all (AC-1 to AC-11)

## Data and accounts
- No accounts, services or stored data: the game is client-only.
- The starting flock is a fixed table (`FLYING_DUCKS`, `SWIMMING_DUCKS`, `WALKING_DUCKS` in `src/scene/layout.ts`), so every fresh load starts the same.
- Manual runs use `npm run dev` in desktop Chrome, once at 1x and once at 2x pixel ratio, in a window large enough for a whole-number scale. The dev build exposes `window.duckDebug.scene` and the `D` key shows the debug panel.
- Known click points in world pixels (480x270): open sky (240, 60); lake (312, 200); meadow (75, 225); horizon gap (240, 145); lake outline (175, 176); off the stage (the letterbox around the canvas).

## Acceptance criteria
- **AC-1** Given a fresh page load, when the scene first renders, then seven ducks are flying, three are swimming and two are walking, and each shows its own animation's frames. Covers flying-ducks-in-the-sky AC-1. Automated: the starting flock has the right count of each kind; manual: count them on screen.
- **AC-2** Given a duck at a fractional position (including mid-bob), when it is drawn, then the sprite lands on whole pixels and the only transform used is the horizontal mirror. Covers AC-2. Automated with a recording stand-in for the canvas context.
- **AC-3** Given each flying duck, when it flies for two full laps, then its anchor is in the sky whenever it is on the stage. Covers AC-3. Automated (exists).
- **AC-4** Given each swimming and walking duck, when it wanders for 20,000 steps, then swimmers stay in the lake clear of the shore band and walkers stay on land, and each actually moves. Covers AC-4. Automated (exists).
- **AC-5** Given a duck moving left, when it is drawn, then it is mirrored; moving right, it is not; for flyers, swimmers and walkers. Covers AC-5. Automated: flyer direction and wanderer facing exist; the mirrored draw call is added.
- **AC-6** Given a flyer reaching either edge, when it wraps, then both ends of the jump are fully off the stage. Covers AC-6. Automated (exists); manual: watch one full crossing and see no pop-in.
- **AC-7** Given the seven flyers, when compared, then speed, altitude and phase all differ and both directions occur; and when the page is reloaded, then the starting layout is identical. Covers AC-7. Automated (exists); manual: reload twice and compare.
- **AC-8** Given the known click points, when each is clicked, then the sky adds a flying duck, the lake a swimming duck and the meadow a walking duck at the clicked spot, while the horizon gap, the lake outline and the letterbox add nothing; and when the pointer position is converted at 1x, 2x and 4x, then the right world pixel is returned. Covers AC-8. Automated: click conversion and kind-at-point exist, spawning is added; manual: click each point.
- **AC-9** Given the flock, when a duck is added or removed through the scene, then it is drawn or no longer drawn without errors; and when every duck is removed, then the pond renders with no errors. Covers AC-9. Automated: each duck has a finite depth value and spawning adds one; manual: remove entities from the console and check the pond still renders.
- **AC-10** Given a clean checkout, when `npm run check` runs, then typecheck, lint, prettier, vitest and the build all pass. Covers AC-10. Automated.
- **AC-11** Given the dev server in Chrome, when the page runs for a minute and one duck of each kind is added by clicking, then movement is smooth, nothing flies over the ground, swims on land or walks on water, and the console has no errors. Covers AC-11. Manual.
- **AC-12** Given a walking duck whose feet are above a tree's base, when it passes the tree, then it is drawn behind the tree; below the base, in front; and flyers are always in front of treetops. Not in the brief's checks: protects the depth sorting. Manual.
- **AC-13** Given the tab was hidden for 30 seconds, when it is shown again, then no duck has jumped across the screen. Not in the brief's checks: protects the capped time step. Manual.
- **AC-14** Given a click after the window is resized or moved to a screen with another pixel ratio, when the stage rescales, then a click still lands on the point under the pointer. Not in the brief's checks: protects click conversion. Manual.

## Edge cases and negative tests
- Click exactly on the stage corners and edges (0,0 and 479,269): a valid point adds the matching duck or nothing; no error.
- Click on the shore band, the footpath edge and the horizon gap: nothing is added.
- Click on top of an existing duck: another duck is added at that spot.
- Click very low in the sky (just above the horizon gap): the flyer starts inside the sky band and never crosses the treeline.
- Click very high (y near 0): the flyer starts at the top of the band and is fully visible.
- Click in the letterbox outside the canvas, and with the pointer outside the window: nothing is added.
- Double-click and rapid clicking: each click adds one duck, none are lost.
- A swimmer or walker with nowhere valid to go: it waits and tries again, with no error and no movement outside its region.
- Ducks overlapping each other, and flyers passing in front of the sun and clouds: allowed, nothing breaks.
- Toggle the debug panel with `D` while ducks move: ducks and panel are unaffected.

## Non-functional checks
- Rendering: pixels stay crisp and square at 1x and 2x pixel ratio, and no sprite is scaled or drawn at a half pixel (AC-2, AC-11).
- Console: a fresh page load and a minute of play with clicks produce no errors or warnings from the game.
- Performance: not tested here, by decision (see Scope).
- Accessibility, security and localisation: not applicable to a click-only, client-only canvas toy; noted as a known gap.

## Automation
Automated with vitest (`npm test`, part of `npm run check`), next to the code:
- Exist now: `src/scene/duckMotion.test.ts` (flyer count and variety, sky bounds, wrapping off-screen, determinism, direction, swimmers and walkers staying in place, facing, which duck a click adds) and `src/engine/viewport.test.ts` (click conversion at several scales and outside the stage).
- To add: a test for the flock's starting counts and for spawning each kind from a click; a test with a recording canvas context for whole-pixel drawing and mirroring (AC-2, AC-5); and a test that a spawned duck is drawable and removable (AC-9).

Manual, in desktop Chrome at 1x and 2x, because there is no browser test setup and the checks are mostly about how it looks: AC-1 (count on screen), AC-6, AC-7 (reload), AC-8 (clicks), AC-9 (remove all ducks), AC-11, AC-12, AC-13 and AC-14. A headless-browser smoke test was considered and not chosen, to avoid a new dependency.

## Exit criteria
- `npm run check` passes with all automated tests, including the three tests to add.
- The manual script passes in Chrome at 1x and 2x with no console errors.
- The three behaviours listed in Scope are either accepted as they are or the brief is updated to match.
- No duck was seen in the wrong place for its kind during any manual run.

<!-- caliber:links -->
## Related specs

- Parent: [Ducks that fly, swim and walk](flying-ducks-in-the-sky.md)
<!-- /caliber:links -->
