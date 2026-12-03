// Pixel-art mallard drake. Parts are hand-drawn ASCII sprites composited per
// animation frame. Frames are 32x32 and face right.

import { Bitmap } from './bitmap.mjs';
import { PAL } from './palette.mjs';

export const FRAME = 32;

const KEY = {
  W: PAL.body,
  w: PAL.bodyShade,
  C: PAL.chest,
  c: PAL.chestDark,
  G: PAL.head,
  g: PAL.headDark,
  H: PAL.headLight,
  Y: PAL.bill,
  y: PAL.billDark,
  K: PAL.black,
  I: PAL.white,
  N: PAL.white,
  T: PAL.white,
  O: PAL.outline,
  B: PAL.wing,
  b: PAL.wingDark,
  L: PAL.wingLight,
  S: PAL.speculum,
  F: PAL.leg,
  f: PAL.legDark,
};

/** Far-side parts reuse the same shapes in darker tones. */
const FAR_KEY = { ...KEY, B: PAL.wingDark, b: PAL.outline, L: PAL.wing, S: '#2c4699' };

// Body, neck and head. 30x20; the back is row 12, the belly row 19.
const TORSO = [
  '..................GGGGG.......',
  '................GGGHHGGG......',
  '...............GGGHGGGGGG.....',
  '...............GGGGGGKIGGYYY..',
  '...............GGGGGGKKGYYYYYY',
  '...............gGGGGGGGGyyyyy.',
  '................gGGGGGGgg.....',
  '.................ggGGGgg......',
  '.................NNNNNN.......',
  '................CCCCCCC.......',
  '..OO............CCCCCCCC......',
  '...OT...........CCCCCCCCC.....',
  '...TTWWWWWWWWWWWCCCCCCCCCC....',
  '...TTWWWWWWWWWWWWCCCCCCCCCC...',
  '....TWWWWWWWWWWWWWCCCCCCCCC...',
  '....wWWWWWWWWWWWWWWCCCCCCCc...',
  '.....wWWWWWWWWWWWWWWCCCCCcc...',
  '.....wwwWWWWWWWWWWWWWccccc....',
  '.......wwwwwwwwwwwwwwwwcc.....',
  '.........wwwwwwwwwwwwwww......',
];

const BLINK_FROM = { K: 'G', I: 'G' };

const WING_FOLDED = [
  '.LLLBBBBBBB...',
  'bBBBBBBBBBBBB.',
  '.bSSSBBBBBBBB.',
  '..bbbbBBBBBB..',
  '......bbbbb...',
];

const WING_UP = [
  'LL........',
  '.LBB......',
  '.bBBB.....',
  '..bBBB....',
  '..bBBBB...',
  '...bSBBB..',
  '...bSSBBB.',
  '....bSBBBB',
  '.....bBBBB',
  '......bBBB',
];

const WING_MID = ['...LLLLBBBB..', 'bbBBBBBSSBBBB', '..bbbbbbbbbbb'];

const WING_DOWN = [
  '......bBBB',
  '.....bBBBB',
  '....bSBBBB',
  '...bSSBBB.',
  '...bSBBB..',
  '..bBBBB...',
  '..bBBB....',
  '.bBBB.....',
  '.LBB......',
  'LL........',
];

const TORSO_X = 1;
const HIP_FAR = [13, 19];
const HIP_NEAR = [17, 19];

/** A part drawn on its own layer and outlined before being placed. */
function part(rows, key, extra) {
  const w = Math.max(...rows.map((r) => r.length)) + 2;
  const h = rows.length + 2;
  const bmp = new Bitmap(w, h);
  bmp.ascii(rows, 1, 1, key);
  if (extra) extra(bmp);
  return bmp.outline(PAL.outline);
}

function placePart(frame, rows, key, x, y) {
  frame.blit(part(rows, key), x - 1, y - 1);
}

function torsoRows(blink) {
  if (!blink) return TORSO;
  return TORSO.map((row) => row.replace(/[KI]/g, (c) => BLINK_FROM[c]));
}

/**
 * Leg from a hip (torso coords) down to a foot. `dx` moves the foot forward
 * (+) or back (-); `lift` raises it off the ground.
 */
function leg(frame, tx, ty, hip, footY, dx, lift, far) {
  const layer = new Bitmap(FRAME, FRAME);
  const color = far ? PAL.legDark : PAL.leg;
  const hx = tx + hip[0];
  const hy = ty + hip[1];
  const fy = footY - lift;
  const fx = hx + dx;
  layer.line(hx, hy, fx, fy - 1, color);
  // Webbed foot pointing forward (3px), toes droop when lifted.
  layer.set(fx - 1, fy, color);
  layer.set(fx, fy, color);
  layer.set(fx + 1, fy, color);
  layer.set(fx + 2, lift > 0 ? fy + 1 : fy, color);
  layer.outline(PAL.outline);
  frame.blit(layer, 0, 0);
}

function groundFrame({ bob = 0, blink = false, legs }) {
  const frame = new Bitmap(FRAME, FRAME);
  const ty = 4 + bob;
  const footY = 29;
  leg(frame, TORSO_X, ty, HIP_FAR, footY, legs.far[0], legs.far[1], true);
  leg(frame, TORSO_X, ty, HIP_NEAR, footY, legs.near[0], legs.near[1], false);
  placePart(frame, torsoRows(blink), KEY, TORSO_X, ty);
  placePart(frame, WING_FOLDED, KEY, TORSO_X + 5, ty + 12);
  return frame;
}

/** Anchors are in frame pixels: the point that sits on the duck's position. */
export const GROUND_ANCHOR = [16, 30];
export const WATER_ANCHOR = [16, 24];
export const FLY_ANCHOR = [16, 22];

function idleFrames() {
  const standing = { near: [0, 0], far: [-1, 0] };
  return [
    groundFrame({ legs: standing }),
    groundFrame({ legs: standing }),
    groundFrame({ bob: 1, legs: standing }),
    groundFrame({ bob: 1, blink: true, legs: standing }),
  ];
}

function walkFrames() {
  return [
    groundFrame({ legs: { near: [3, 0], far: [-3, 0] } }),
    groundFrame({ bob: -1, legs: { near: [0, 2], far: [0, 0] } }),
    groundFrame({ legs: { near: [-3, 0], far: [3, 0] } }),
    groundFrame({ bob: -1, legs: { near: [0, 0], far: [0, 2] } }),
  ];
}

function swimFrames() {
  const waterline = WATER_ANCHOR[1];
  const bobs = [0, 0, 1, 1];
  return bobs.map((bob, i) => {
    const frame = new Bitmap(FRAME, FRAME);
    const ty = 7 + bob;
    placePart(frame, torsoRows(false), KEY, TORSO_X, ty);
    placePart(frame, WING_FOLDED, KEY, TORSO_X + 5, ty + 12);
    frame.clearBelow(waterline);
    // Waterline sparkle across the body, shimmering between frames.
    for (let x = 4; x <= 28; x++) {
      if (!frame.isSet(x, waterline - 1) && x > 6 && x < 27) continue;
      const on = (x + i) % 4 !== 0;
      frame.set(x, waterline, on ? PAL.foam : PAL.waterLight);
    }
    frame.set(3, waterline, PAL.waterLight);
    frame.set(29, waterline, PAL.waterLight);
    // Wake trailing behind the tail.
    const wake = [0, 1, 2, 3][i];
    for (const base of [0, 4]) {
      const x = 2 - ((base + wake) % 8);
      if (x >= 0) frame.set(x, waterline, PAL.waterLight);
      if (x + 1 >= 0) frame.set(x + 1, waterline, PAL.foam);
    }
    return frame;
  });
}

function flyFrame(wing, bob) {
  const frame = new Bitmap(FRAME, FRAME);
  const ty = 8 + bob;
  const tx = TORSO_X;
  const [rows, ox, oy] = wing;
  // Far wing, slightly offset behind the body.
  placePart(frame, rows, FAR_KEY, tx + ox - 2, ty + oy - 1);
  // Tucked feet trailing under the tail.
  const feet = new Bitmap(FRAME, FRAME);
  feet.line(tx + 9, ty + 19, tx + 6, ty + 20, PAL.leg);
  feet.set(tx + 5, ty + 20, PAL.leg);
  feet.outline(PAL.outline);
  frame.blit(feet, 0, 0);
  placePart(frame, torsoRows(false), KEY, tx, ty);
  placePart(frame, rows, KEY, tx + ox, ty + oy);
  return frame;
}

function flyFrames() {
  const up = [WING_UP, 6, 3];
  const mid = [WING_MID, 2, 11];
  const down = [WING_DOWN, 6, 13];
  return [flyFrame(up, 1), flyFrame(mid, 0), flyFrame(down, -1), flyFrame(mid, 0)];
}

export const DUCK_ANIMATIONS = [
  { name: 'idle', fps: 4, frames: idleFrames, anchor: GROUND_ANCHOR },
  { name: 'walk', fps: 8, frames: walkFrames, anchor: GROUND_ANCHOR },
  { name: 'swim', fps: 5, frames: swimFrames, anchor: WATER_ANCHOR },
  { name: 'fly', fps: 10, frames: flyFrames, anchor: FLY_ANCHOR },
];
