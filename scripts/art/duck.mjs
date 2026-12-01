// Cartoon mallard drake, drawn procedurally so every animation frame is
// consistent. All coordinates are in a 256x256 frame; the duck faces right.

import { OUTLINE, PALETTE as C, n, rad } from './common.mjs';

export const FRAME = 256;
/** Frame pixels per world unit (frames are rendered at 2x for crisp scaling). */
export const DENSITY = 2;

const SW = 5; // outline stroke width

// ---------------------------------------------------------------------------
// Geometry helpers

/** Apply a point mapping to an SVG path made of absolute M/L/C/Q/Z commands. */
function mapPath(d, fn) {
  const tokens = d.match(/[MLCQZ]|-?\d*\.?\d+/g);
  let out = '';
  let i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i++];
    out += `${cmd} `;
    if (cmd === 'Z') continue;
    const pairs = cmd === 'C' ? 3 : cmd === 'Q' ? 2 : 1;
    for (let k = 0; k < pairs; k++) {
      const [x, y] = fn(Number(tokens[i]), Number(tokens[i + 1]));
      i += 2;
      out += `${n(x)} ${n(y)} `;
    }
  }
  return out.trim();
}

function ellipsePath(cx, cy, rx, ry) {
  const k = 0.5523;
  return [
    `M ${cx + rx} ${cy}`,
    `C ${cx + rx} ${cy + ry * k} ${cx + rx * k} ${cy + ry} ${cx} ${cy + ry}`,
    `C ${cx - rx * k} ${cy + ry} ${cx - rx} ${cy + ry * k} ${cx - rx} ${cy}`,
    `C ${cx - rx} ${cy - ry * k} ${cx - rx * k} ${cy - ry} ${cx} ${cy - ry}`,
    `C ${cx + rx * k} ${cy - ry} ${cx + rx} ${cy - ry * k} ${cx + rx} ${cy}`,
    'Z',
  ].join(' ');
}

function rotate([x, y], angleDeg) {
  const a = rad(angleDeg);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

// ---------------------------------------------------------------------------
// Static shapes (body-local coordinates, body centre at 0,0)

const BODY =
  'M -82 -30 C -60 -22 -40 -32 -10 -35 C 30 -39 64 -24 72 0 C 78 28 52 46 10 46 C -30 46 -62 36 -72 14 C -78 2 -82 -12 -82 -30 Z';
const CHEST = 'M 24 -42 C 56 -40 82 -12 78 16 C 74 36 50 48 26 42 C 40 20 40 -12 24 -42 Z';
const TAIL = 'M -58 -24 C -68 -26 -78 -28 -86 -32 C -84 -14 -80 0 -70 12 C -64 0 -60 -12 -58 -24 Z';
const FOLDED_WING = 'M 38 -16 C 22 -32 -24 -31 -66 -16 C -56 -4 -36 10 -4 12 C 24 12 40 2 38 -16 Z';
const FOLDED_SPECULUM = 'M -52 -6 C -40 1 -26 5 -12 7 L -16 -1 C -28 -2 -40 -6 -50 -12 Z';
const FOLDED_TIP = 'M -66 -16 C -58 -22 -46 -22 -38 -16 C -44 -9 -56 -8 -66 -16 Z';

const WING_UP =
  'M 22 0 C 26 -40 12 -88 -32 -124 C -32 -112 -36 -108 -46 -106 C -42 -98 -46 -92 -56 -90 C -50 -82 -52 -74 -62 -70 C -52 -60 -50 -50 -52 -40 C -42 -28 -34 -14 -30 0 C -22 12 12 12 22 0 Z';
const WING_SPECULUM = 'M -52 -40 C -42 -28 -34 -14 -30 0 L -16 0 C -20 -14 -28 -30 -38 -44 Z';
const WING_FEATHER_LINES = [
  'M -46 -106 Q -30 -96 -18 -84',
  'M -56 -90 Q -38 -80 -22 -70',
  'M -62 -70 Q -44 -62 -28 -56',
];

const FOOT =
  'M -5 -3 C 4 -4 16 -2 25 3 C 27 5 26 7 23 7 L 25 10 C 22 12 16 11 12 10 L 11 12 C 6 13 0 11 -4 8 C -8 5 -8 0 -5 -3 Z';

const BILL = 'M 16 -2 C 30 -9 46 -7 54 2 C 54 10 40 14 18 11 Z';
const BILL_SHADE = 'M 18 5 Q 38 8 53 5 C 50 11 38 14 18 11 Z';

const HIP_NEAR = [16, 32];
const HIP_FAR = [-4, 30];
/** Y of the ankle when a foot is planted; the sole then rests on GROUND_Y. */
const ANKLE_GROUND_Y = 222;
export const GROUND_Y = 233;

// ---------------------------------------------------------------------------
// Part renderers

function foot(ax, ay, angle, fill, extra = '') {
  return `<path d="${FOOT}" transform="translate(${n(ax)} ${n(ay)}) rotate(${n(angle)})" fill="${fill}" stroke="${OUTLINE}" stroke-width="${SW - 1}" stroke-linejoin="round" ${extra}/>`;
}

function leg(hip, ankle, footAngle, fill) {
  const line = `M ${n(hip[0])} ${n(hip[1])} L ${n(ankle[0])} ${n(ankle[1])}`;
  return (
    `<path d="${line}" stroke="${OUTLINE}" stroke-width="11" stroke-linecap="round" fill="none"/>` +
    `<path d="${line}" stroke="${fill}" stroke-width="6" stroke-linecap="round" fill="none"/>` +
    foot(ankle[0], ankle[1], footAngle, fill)
  );
}

function bodyToFrame(pose, p) {
  const [rx, ry] = rotate(p, pose.tilt);
  return [pose.x + rx, pose.y + ry];
}

/** Standing / walking leg that keeps the planted foot on the ground line. */
function groundLeg(pose, hipLocal, { angle, lift }, fill) {
  const hip = bodyToFrame(pose, hipLocal);
  const ankleY = ANKLE_GROUND_Y - lift;
  const ankleX = hip[0] + (ankleY - hip[1]) * Math.tan(rad(angle));
  return leg(hip, [ankleX, ankleY], lift > 0 ? lift * 2.2 : 0, fill);
}

/** Free swinging leg (used for paddling under water). */
function freeLeg(pose, hipLocal, angle, length, fill) {
  const hip = bodyToFrame(pose, hipLocal);
  const a = rad(angle);
  const ankle = [hip[0] + Math.sin(a) * length, hip[1] + Math.cos(a) * length];
  return leg(hip, ankle, -angle * 0.6 + 10, fill);
}

function tuckedFeet() {
  return (
    `<path d="M -18 36 L -46 40" stroke="${OUTLINE}" stroke-width="11" stroke-linecap="round"/>` +
    `<path d="M -18 36 L -46 40" stroke="${C.duckLeg}" stroke-width="6" stroke-linecap="round"/>` +
    foot(-46, 40, 168, C.duckLeg)
  );
}

function wingTransform(pose, far) {
  const { lift, sweep } = pose.wing;
  const pivot = far ? [-6, -28] : [14, -22];
  const size = far ? 0.8 : 0.86;
  return (x, y) => {
    const [rx, ry] = rotate([x * size, y * size * lift], sweep + (far ? -16 : 0));
    return [pivot[0] + rx, pivot[1] + ry];
  };
}

function flapWing(pose, id, far) {
  const fn = wingTransform(pose, far);
  const shape = mapPath(WING_UP, fn);
  const clip = `${id}-${far ? 'fw' : 'nw'}`;
  const base = far ? C.duckWingFar : C.duckWing;
  const dark = far ? '#5f5143' : C.duckWingDark;
  const light = far ? '#988670' : C.duckWingLight;
  const defs = `<clipPath id="${clip}"><path d="${shape}"/></clipPath>`;
  const inner =
    `<path d="${shape}" fill="${base}"/>` +
    `<g clip-path="url(#${clip})">` +
    `<path d="${mapPath(ellipsePath(-36, -104, 34, 30), fn)}" fill="${dark}"/>` +
    `<path d="${mapPath(ellipsePath(-2, -18, 26, 30), fn)}" fill="${light}"/>` +
    `<path d="${mapPath(WING_SPECULUM, fn)}" fill="${far ? '#2f4ea8' : C.duckSpeculum}"/>` +
    WING_FEATHER_LINES.map(
      (l) =>
        `<path d="${mapPath(l, fn)}" stroke="${OUTLINE}" stroke-opacity="0.35" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    ).join('') +
    `</g>` +
    `<path d="${shape}" fill="none" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  return { defs, inner };
}

function foldedWing() {
  return (
    `<path d="${FOLDED_WING}" fill="${C.duckWing}" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<path d="${FOLDED_TIP}" fill="${C.duckWingDark}"/>` +
    `<path d="${FOLDED_SPECULUM}" fill="${C.duckSpeculum}" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M 22 -12 C 8 -6 -8 -4 -24 -6" stroke="${OUTLINE}" stroke-opacity="0.3" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M 18 0 C 4 4 -12 4 -30 0" stroke="${OUTLINE}" stroke-opacity="0.25" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="${FOLDED_WING}" fill="none" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>`
  );
}

function neckPoints(pose) {
  const base = pose.flying ? [54, -12] : [50, -20];
  const head = [base[0] + pose.head[0], base[1] + pose.head[1]];
  const collar = [base[0] + (head[0] - base[0]) * 0.42, base[1] + (head[1] - base[1]) * 0.42];
  return { base, head, collar };
}

function neckOutline(pose) {
  const { base, head } = neckPoints(pose);
  return `<path d="M ${n(base[0])} ${n(base[1])} L ${n(head[0])} ${n(head[1])}" stroke="${OUTLINE}" stroke-width="35" stroke-linecap="round"/>`;
}

function neckFill(pose) {
  const { base, head, collar } = neckPoints(pose);
  const dx = head[0] - base[0];
  const dy = head[1] - base[1];
  const len = Math.hypot(dx, dy);
  const px = (-dy / len) * 12.5;
  const py = (dx / len) * 12.5;
  return (
    `<path d="M ${n(base[0])} ${n(base[1])} L ${n(collar[0])} ${n(collar[1])}" stroke="${C.duckChest}" stroke-width="25" stroke-linecap="round"/>` +
    `<path d="M ${n(collar[0])} ${n(collar[1])} L ${n(head[0])} ${n(head[1])}" stroke="${C.duckHead}" stroke-width="25" stroke-linecap="round"/>` +
    `<path d="M ${n(collar[0] - px)} ${n(collar[1] - py)} L ${n(collar[0] + px)} ${n(collar[1] + py)}" stroke="#ffffff" stroke-width="4.5"/>`
  );
}

function head(pose) {
  const { head: h } = neckPoints(pose);
  const eye =
    pose.eye === 'closed'
      ? `<path d="M 2 -6 Q 8 -1 14 -6" stroke="${OUTLINE}" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : `<circle cx="8" cy="-6" r="7.5" fill="#ffffff" stroke="${OUTLINE}" stroke-width="3"/>` +
        `<circle cx="10" cy="-6" r="4.2" fill="${OUTLINE}"/>` +
        `<circle cx="11.6" cy="-7.8" r="1.6" fill="#ffffff"/>`;
  return (
    `<g transform="translate(${n(h[0])} ${n(h[1])}) rotate(${n(pose.headTilt)})">` +
    `<ellipse cx="0" cy="0" rx="27" ry="25" fill="${C.duckHead}" stroke="${OUTLINE}" stroke-width="${SW}"/>` +
    `<ellipse cx="-9" cy="-11" rx="11" ry="6" transform="rotate(-25 -9 -11)" fill="${C.duckHeadLight}" opacity="0.75"/>` +
    `<path d="${BILL}" fill="${C.duckBill}"/>` +
    `<path d="${BILL_SHADE}" fill="${C.duckBillShade}"/>` +
    `<path d="M 22 5 Q 38 8 52 4" stroke="${OUTLINE}" stroke-width="2.5" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="31" cy="0" rx="2.4" ry="1.4" fill="${OUTLINE}"/>` +
    `<path d="${BILL}" fill="none" stroke="${OUTLINE}" stroke-width="${SW - 1}" stroke-linejoin="round"/>` +
    eye +
    `</g>`
  );
}

function tailCurl(pose) {
  return `<path d="M -66 -27 C -72 -42 -60 -50 -54 -42" transform="rotate(${n(pose.tailWag)} -66 -24)" stroke="${OUTLINE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
}

/** The torso (body, chest, tail, wing, neck and head) in body-local coordinates. */
function torso(pose, id) {
  const clip = `${id}-body`;
  let defs = `<clipPath id="${clip}"><path d="${BODY}"/></clipPath>`;
  let back = '';
  let front;
  if (pose.wing.mode === 'flap') {
    const far = flapWing(pose, id, true);
    const near = flapWing(pose, id, false);
    defs += far.defs + near.defs;
    back = far.inner;
    front = near.inner;
  } else {
    front = foldedWing();
  }
  const inner =
    back +
    tailCurl(pose) +
    neckOutline(pose) +
    `<path d="${BODY}" fill="${C.duckBody}"/>` +
    `<g clip-path="url(#${clip})">` +
    `<path d="${ellipsePath(-4, 46, 92, 20)}" fill="${C.duckBodyShade}"/>` +
    `<path d="${TAIL}" fill="${C.duckTail}"/>` +
    `<path d="${CHEST}" fill="${C.duckChest}"/>` +
    `<path d="${ellipsePath(56, 34, 30, 12)}" fill="${C.duckChestShade}" opacity="0.7"/>` +
    `<path d="M -40 -27 C -10 -35 18 -35 40 -27" stroke="#ffffff" stroke-opacity="0.45" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `</g>` +
    `<path d="${BODY}" fill="none" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    neckFill(pose) +
    front +
    head(pose);
  return {
    defs,
    svg: `<g transform="translate(${n(pose.x)} ${n(pose.y)}) rotate(${n(pose.tilt)})">${inner}</g>`,
  };
}

/** Render one frame of the duck. `id` must be unique inside the final SVG. */
export function duckFrame(pose, id) {
  let defs = '';
  let svg = '';

  if (pose.legs.mode === 'ground') {
    svg += groundLeg(pose, HIP_FAR, pose.legs.far, C.duckLegFar);
    svg += groundLeg(pose, HIP_NEAR, pose.legs.near, C.duckLeg);
  }

  const t = torso(pose, id);
  defs += t.defs;

  if (pose.legs.mode === 'tucked') {
    svg += `<g transform="translate(${n(pose.x)} ${n(pose.y)}) rotate(${n(pose.tilt)})">${tuckedFeet()}</g>`;
    svg += t.svg;
  } else if (pose.legs.mode === 'paddle') {
    const wl = pose.waterline;
    const above = `${id}-above`;
    const below = `${id}-below`;
    defs +=
      `<clipPath id="${above}"><rect x="0" y="0" width="${FRAME}" height="${n(wl)}"/></clipPath>` +
      `<clipPath id="${below}"><rect x="0" y="${n(wl)}" width="${FRAME}" height="${n(FRAME - wl)}"/></clipPath>`;
    // Submerged part: a soft silhouette and paddling feet seen through the water.
    svg +=
      `<g clip-path="url(#${below})">` +
      `<g transform="translate(${n(pose.x)} ${n(pose.y)}) rotate(${n(pose.tilt)})"><path d="${BODY}" fill="#174a73" opacity="0.28"/></g>` +
      `<g opacity="0.45">` +
      freeLeg(pose, HIP_FAR, pose.legs.far, 28, C.duckLegFar) +
      freeLeg(pose, HIP_NEAR, pose.legs.near, 28, C.duckLeg) +
      `</g></g>`;
    // Ripple ring around the duck (the far half is hidden by the body).
    svg += `<ellipse cx="${n(pose.x - 4)}" cy="${n(wl + 2)}" rx="96" ry="10" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="3"/>`;
    svg += `<g clip-path="url(#${above})">${t.svg}</g>`;
    // Waterline highlight across the body.
    const x0 = pose.x - 74;
    const x1 = pose.x + 70;
    svg += `<path d="M ${n(x0)} ${n(wl)} Q ${n((x0 + x1) / 2)} ${n(wl + 4)} ${n(x1)} ${n(wl)}" stroke="#ffffff" stroke-opacity="0.85" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    // Wake lines trailing behind, scrolling seamlessly over the loop.
    for (let k = 0; k < 3; k++) {
      const d = (k * 12 + pose.wakePhase * 12) % 36;
      const x = pose.x - 80 - d;
      const op = 0.75 * (1 - d / 36);
      svg += `<path d="M ${n(x - 7)} ${n(wl + 3)} Q ${n(x)} ${n(wl - 2)} ${n(x + 7)} ${n(wl + 3)}" stroke="#ffffff" stroke-opacity="${n(op)}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
  } else {
    svg += t.svg;
  }

  return { defs, svg };
}

// ---------------------------------------------------------------------------
// Animations

const basePose = {
  x: 120,
  y: 150,
  tilt: 0,
  head: [10, -42],
  headTilt: 0,
  tailWag: 0,
  eye: 'open',
  flying: false,
  wing: { mode: 'folded' },
  legs: { mode: 'ground', near: { angle: 4, lift: 0 }, far: { angle: -4, lift: 0 } },
};

function walkPose(i, count) {
  const p = (i / count) * Math.PI * 2;
  const legFor = (phase) => ({
    angle: 26 * Math.sin(phase),
    lift: Math.max(0, Math.cos(phase)) * 11,
  });
  return {
    ...basePose,
    y: 152 - 3 * Math.abs(Math.cos(p)),
    tilt: 3 * Math.sin(p),
    head: [10 + 3 * Math.cos(2 * p), -42 + Math.abs(Math.sin(p)) * 2],
    headTilt: -2 * Math.sin(p),
    tailWag: 6 * Math.sin(p),
    legs: { mode: 'ground', near: legFor(p), far: legFor(p + Math.PI) },
  };
}

function idlePose(i, count) {
  const p = (i / count) * Math.PI * 2;
  return {
    ...basePose,
    y: 152 + 1.5 * Math.sin(p),
    head: [10 + 1.5 * Math.sin(p), -42 + 1.5 * Math.sin(p)],
    headTilt: 2 * Math.sin(p),
    tailWag: 4 * Math.sin(p * 2),
    eye: i === Math.floor(count * 0.6) ? 'closed' : 'open',
  };
}

function flyPose(i, count) {
  const p = ((i + 0.5) / count) * Math.PI * 2;
  const c = Math.cos(p);
  const lift = Math.sign(c) * (0.3 + 0.7 * Math.abs(c));
  return {
    ...basePose,
    x: 100,
    y: 132 - 6 * Math.sin(p),
    tilt: -4 + 2 * Math.cos(p),
    flying: true,
    head: [36, -18 + 2 * Math.sin(p)],
    headTilt: 8,
    tailWag: -10,
    wing: { mode: 'flap', lift, sweep: -8 + 10 * Math.sin(p) },
    legs: { mode: 'tucked' },
  };
}

function swimPose(i, count) {
  const p = (i / count) * Math.PI * 2;
  return {
    ...basePose,
    x: 130,
    y: 152 + 1.8 * Math.sin(p),
    tilt: 1.5 * Math.sin(p + 0.6),
    head: [10 + 2 * Math.sin(p), -42],
    headTilt: Math.sin(p),
    tailWag: 5 * Math.sin(p),
    waterline: 172,
    wakePhase: i / count,
    legs: { mode: 'paddle', near: 40 * Math.sin(p), far: 40 * Math.sin(p + Math.PI) },
  };
}

/**
 * Animation definitions. `anchor` is the point (in frame pixels) that maps to
 * the duck's world position: feet on the ground, the waterline, or the body
 * centre while flying.
 */
export const DUCK_ANIMATIONS = [
  { name: 'idle', frames: 6, fps: 5, pose: idlePose, anchor: [120, GROUND_Y] },
  { name: 'walk', frames: 8, fps: 12, pose: walkPose, anchor: [120, GROUND_Y] },
  { name: 'swim', frames: 6, fps: 8, pose: swimPose, anchor: [130, 172] },
  { name: 'fly', frames: 8, fps: 14, pose: flyPose, anchor: [100, 132] },
];
