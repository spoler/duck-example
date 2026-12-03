// Pixel-art scenery. One pixel = one world unit (the stage is 480x270).
// Props that sway in the wind get a strip of pre-sheared frames.

import { Bitmap, bayer, rng } from './bitmap.mjs';
import { PAL } from './palette.mjs';

/** Builds a prop description; `frames` are Bitmaps of equal size. */
function prop(name, frames, anchor, extra = {}) {
  return { name, frames, anchor, ...extra };
}

/** Lean offsets (pixels at the top) for sway frames, from left to right. */
const SWAY_STEPS = [-2, -1, 0, 1, 2];

function swayFrames(base, maxShift, baseY, outline = PAL.outline) {
  return SWAY_STEPS.map((step) => {
    const lean = (step / 2) * maxShift;
    const sheared = base.sheared((y) => {
      const t = Math.max(0, (baseY - y) / baseY);
      return lean * t * t;
    });
    return sheared.outline(outline);
  });
}

// ---------------------------------------------------------------------------
// Sun and clouds

function sun() {
  return [0, 1].map((f) => {
    const b = new Bitmap(40, 40);
    const c = 20;
    // Rays: alternating long and short, swapping every frame.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      const long = (i + f) % 2 === 0;
      const r0 = 12;
      const r1 = long ? 19 : 16;
      b.line(
        c + Math.cos(a) * r0,
        c + Math.sin(a) * r0,
        c + Math.cos(a) * r1,
        c + Math.sin(a) * r1,
        PAL.sunRay,
      );
    }
    b.circle(c, c, 10, PAL.sunDark);
    b.circle(c, c, 9, PAL.sun);
    b.ellipse(c - 3, c - 3, 5, 4, PAL.sunLight, b.paint);
    b.set(c - 5, c - 4, PAL.white);
    b.set(c - 4, c - 5, PAL.white);
    return b;
  });
}

function cloud(name, blobs, w, h) {
  const b = new Bitmap(w, h);
  for (const [x, y, r] of blobs) b.circle(x, y, r, PAL.cloudShade);
  // Lit upper part: same blobs nudged up.
  for (const [x, y, r] of blobs) b.ellipse(x - 0.5, y - 1.5, r - 0.5, r - 1, PAL.cloud, b.paint);
  // Flat-ish shaded base with a dither band.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!b.isSet(x, y)) continue;
      if (y >= h - 4 && bayer(x, y) < 0.5) b.set(x, y, PAL.cloudShade);
    }
  }
  b.outline(PAL.cloudEdge);
  return prop(name, [b], [w / 2, h / 2]);
}

// ---------------------------------------------------------------------------
// Hills (480 px wide strips)

function ridge(x, waves) {
  return waves.reduce((sum, [amp, freq, phase]) => sum + amp * Math.sin(x * freq + phase), 0);
}

function hillsFar() {
  const w = 480;
  const h = 80;
  const b = new Bitmap(w, h);
  for (let x = 0; x < w; x++) {
    const top = Math.round(
      34 +
        ridge(x, [
          [12, 0.017, 0.4],
          [6, 0.041, 1.8],
          [2, 0.11, 0.2],
        ]),
    );
    for (let y = top; y < h; y++) {
      const t = (y - top) / 10;
      b.set(x, y, t < 1 && bayer(x, y) > t ? PAL.hillFarLight : PAL.hillFar);
    }
    b.set(x, top, PAL.hillFarLight);
  }
  return prop('hills-far', [b], [0, h]);
}

function hillsNear() {
  const w = 480;
  const h = 64;
  const b = new Bitmap(w, h);
  const rand = rng(17);
  const tops = [];
  for (let x = 0; x < w; x++) {
    tops.push(
      Math.round(
        30 +
          ridge(x, [
            [7, 0.023, 2.2],
            [4, 0.057, 0.7],
          ]),
      ),
    );
  }
  // Little trees sitting on the ridge.
  for (let x = 4; x < w; x += 6 + Math.floor(rand() * 10)) {
    const top = tops[x];
    if (rand() < 0.45) {
      const th = 6 + Math.floor(rand() * 5);
      b.polygon(
        [
          [x + 0.5, top - th],
          [x + 3.5, top + 1],
          [x - 2.5, top + 1],
        ],
        PAL.pine,
      );
    } else {
      const r = 2.5 + rand() * 1.5;
      b.circle(x + 0.5, top - r + 1, r, PAL.hillNearDark);
      b.set(x - 1, Math.round(top - r * 1.4 + 1), PAL.leaf);
    }
  }
  for (let x = 0; x < w; x++) {
    const top = tops[x];
    for (let y = top; y < h; y++) {
      const t = (y - top) / 8;
      b.set(x, y, t < 1 && bayer(x, y) > t ? PAL.hillNearLight : PAL.hillNear);
    }
  }
  return prop('hills-near', [b], [0, h]);
}

// ---------------------------------------------------------------------------
// Trees, bushes and rocks

const LEAF_COLORS = new Set(
  [PAL.leaf, PAL.leafDark, PAL.leafLight].map((c) => parseInt(c.slice(1), 16)),
);

function isLeaf(b, x, y) {
  const p = b.get(x, y);
  return p !== null && p[3] > 0 && LEAF_COLORS.has((p[0] << 16) | (p[1] << 8) | p[2]);
}

function leafyBlobs(b, blobs, seed = 3) {
  for (const [x, y, r] of blobs) b.circle(x, y, r, PAL.leafDark);
  for (const [x, y, r] of blobs) b.ellipse(x - 1, y - 1.2, r - 1, r - 1.4, PAL.leaf, b.paint);
  for (const [x, y, r] of blobs)
    b.ellipse(x - r * 0.4, y - r * 0.45, r * 0.38, r * 0.3, PAL.leafLight, b.paint);
  // Scattered little leaf clusters for texture.
  const rand = rng(seed);
  const count = Math.round((b.width * b.height) / 40);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rand() * b.width);
    const y = Math.floor(rand() * b.height);
    if (!isLeaf(b, x, y)) continue;
    const light = rand() < 0.35;
    const color = light ? PAL.leafLight : PAL.leafDark;
    for (const [px, py] of light
      ? [
          [x, y],
          [x + 1, y - 1],
        ]
      : [
          [x, y],
          [x + 1, y - 1],
          [x + 2, y],
        ]) {
      if (isLeaf(b, px, py)) b.set(px, py, color);
    }
  }
}

function oakTree(name, s) {
  const w = Math.round(60 * s);
  const h = Math.round(76 * s);
  const cx = w / 2;
  const base = h - 2;
  const b = new Bitmap(w, h);
  // Trunk with a branch.
  b.polygon(
    [
      [cx - 4 * s, base],
      [cx - 2.5 * s, base - 30 * s],
      [cx + 2.5 * s, base - 30 * s],
      [cx + 4.5 * s, base],
    ],
    PAL.trunk,
  );
  b.line(cx + 1, base - 22 * s, cx + 1, base - 2, PAL.trunkDark);
  b.line(cx, base - 24 * s, cx + 9 * s, base - 34 * s, PAL.trunk);
  b.line(cx + 1, base - 24 * s, cx + 10 * s, base - 34 * s, PAL.trunk);
  leafyBlobs(b, [
    [cx - 15 * s, 30 * s, 12 * s],
    [cx - 5 * s, 20 * s, 15 * s],
    [cx + 10 * s, 22 * s, 14 * s],
    [cx + 18 * s, 33 * s, 10 * s],
    [cx, 36 * s, 13 * s],
    [cx + 2 * s, 12 * s, 10 * s],
  ]);
  b.outline(PAL.outline);
  // Ground shadow.
  for (let x = Math.round(cx - 12 * s); x <= Math.round(cx + 12 * s); x++) {
    if (!b.isSet(x, base + 1) && bayer(x, base + 1) < 0.5) b.set(x, base + 1, PAL.grass3);
  }
  return prop(name, [b], [Math.round(cx), base + 1]);
}

function pineTree(name, s) {
  const w = Math.round(36 * s);
  const h = Math.round(70 * s);
  const cx = w / 2;
  const base = h - 2;
  const b = new Bitmap(w, h);
  b.rect(
    Math.round(cx - 2 * s),
    Math.round(base - 11 * s),
    Math.max(3, Math.round(4 * s)),
    Math.round(11 * s) + 1,
    PAL.trunk,
  );
  const tiers = [
    [base - 40 * s, base - 8 * s, 16 * s],
    [base - 54 * s, base - 26 * s, 12.5 * s],
    [base - 66 * s, base - 42 * s, 9 * s],
  ];
  for (const [top, bottom, half] of tiers) {
    b.polygon(
      [
        [cx, top],
        [cx + half, bottom],
        [cx - half, bottom],
      ],
      PAL.pine,
    );
    // Lit left edge.
    for (let y = Math.ceil(top + 3); y < bottom - 1; y++) {
      const k = (y - top) / (bottom - top);
      const x = Math.round(cx - half * k + 2);
      b.paint(x, y, PAL.pineLight);
      if (k > 0.4) b.paint(x + 1, y, PAL.pineLight);
    }
    for (let x = Math.round(cx - half + 1); x < cx + half - 1; x++)
      b.paint(x, Math.round(bottom - 1), PAL.leafDark);
  }
  b.outline(PAL.outline);
  return prop(name, [b], [Math.round(cx), base + 1]);
}

function bush(name, flowers, seed) {
  const w = 34;
  const h = 22;
  const b = new Bitmap(w, h);
  leafyBlobs(b, [
    [8, 14, 6],
    [15, 10, 8],
    [24, 11, 7],
    [28, 15, 4.5],
    [18, 15, 6],
  ]);
  if (flowers) {
    const rand = rng(seed);
    for (let i = 0; i < 7; i++) {
      const x = 5 + Math.floor(rand() * 24);
      const y = 5 + Math.floor(rand() * 11);
      if (b.isSet(x, y)) {
        b.set(x, y, flowers);
        b.paint(x + 1, y, PAL.petalPinkDark);
      }
    }
  }
  b.outline(PAL.outline);
  return prop(name, [b], [17, 21]);
}

function rock(name, points, w, h, mossy) {
  const b = new Bitmap(w, h);
  b.polygon(points, PAL.rock);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!b.isSet(x, y)) continue;
      const shade = (x / w) * 0.6 + (y / h) * 0.7;
      if (shade > 0.85 || (shade > 0.7 && bayer(x, y) < 0.5)) b.set(x, y, PAL.rockDark);
    }
  }
  // Highlight along the upper left edge.
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (b.isSet(x, y)) {
        if (x < w * 0.6) b.set(x, y + 1, PAL.rockLight);
        if (mossy && x > w * 0.2 && x < w * 0.65) b.set(x, y, PAL.moss);
        break;
      }
    }
  }
  b.outline(PAL.outline);
  return prop(name, [b], [Math.round(w / 2), h - 1]);
}

// ---------------------------------------------------------------------------
// Reeds, grass, flowers (sway frames)

function reeds(name, seed, blades, tails) {
  const w = 28;
  const h = 46;
  const base = h - 2;
  const b = new Bitmap(w, h);
  const rand = rng(seed);
  const shades = [PAL.reedDark, PAL.reed, PAL.reedLight];
  for (let i = 0; i < blades; i++) {
    const x = 7 + Math.floor(rand() * (w - 14));
    const top = base - 16 - Math.floor(rand() * 22);
    const lean = Math.round((rand() - 0.5) * 8);
    b.line(x, base, x + lean, top, shades[i % 3]);
    b.line(x + 1, base, x + lean, top + 3, shades[i % 3]);
  }
  for (let i = 0; i < tails; i++) {
    const x = tails === 1 ? 14 : 8 + Math.round((i / (tails - 1)) * 12);
    const top = base - 34 - Math.floor(rand() * 8);
    b.line(x, base, x, top, PAL.reed);
    b.set(x, top - 1, PAL.cattail);
    b.rect(x - 1, top + 1, 3, 7, PAL.cattail);
    b.line(x - 1, top + 2, x - 1, top + 6, PAL.cattailLight);
  }
  return prop(name, swayFrames(b, 3, base), [14, base + 1], { sway: true });
}

function grassTuft(name, seed, w, h, blades) {
  const base = h - 2;
  const b = new Bitmap(w, h);
  const rand = rng(seed);
  const shades = [PAL.grass3, PAL.grass2, PAL.grass1, PAL.grassDark];
  for (let i = 0; i < blades; i++) {
    const t = blades === 1 ? 0.5 : i / (blades - 1);
    const x = Math.round(2 + t * (w - 5));
    const height = Math.round((h - 3) * (0.55 + rand() * 0.45) * (1 - Math.abs(t - 0.5) * 0.7));
    const lean = Math.round((t - 0.5) * 5);
    b.line(x, base, x + lean, base - height, shades[i % shades.length]);
  }
  return prop(name, swayFrames(b, 2, base, PAL.grassDark), [Math.round(w / 2), base + 1], {
    sway: true,
  });
}

function flowers(name, seed, petal, center) {
  const w = 16;
  const h = 13;
  const base = h - 2;
  const b = new Bitmap(w, h);
  const rand = rng(seed);
  for (let i = 0; i < 3; i++) {
    const x = 3 + i * 5;
    const top = base - 5 - Math.floor(rand() * 3);
    b.line(x, base, x, top + 1, PAL.grass3);
    b.set(x - 1, top, petal);
    b.set(x + 1, top, petal);
    b.set(x, top - 1, petal);
    b.set(x, top + 1, petal);
    b.set(x, top, center);
  }
  b.set(1, base, PAL.grass2);
  b.set(8, base - 1, PAL.grass2);
  return prop(name, swayFrames(b, 1, base, PAL.grassDark), [8, base + 1], { sway: true });
}

// ---------------------------------------------------------------------------
// Lily pads (float on the water, anchored at their centre)

function lilyPad(name, rx, withFlower) {
  const ry = Math.max(2.5, rx * 0.42);
  const w = Math.ceil(rx * 2 + 4);
  const h = Math.ceil(ry * 2 + (withFlower ? 8 : 4));
  const cx = w / 2;
  const cy = h - ry - 2;
  const b = new Bitmap(w, h);
  b.ellipse(cx, cy, rx, ry, PAL.pad);
  b.ellipse(cx - rx * 0.25, cy - ry * 0.3, rx * 0.5, ry * 0.45, PAL.padLight, b.paint);
  // Notch.
  b.polygon(
    [
      [cx, cy],
      [cx + rx + 1, cy - 2],
      [cx + rx + 1, cy + 1],
    ],
    null,
  );
  if (withFlower) {
    const fx = Math.round(cx - 1);
    const fy = Math.round(cy - 3);
    b.set(fx - 2, fy, PAL.petalPinkDark);
    b.set(fx + 2, fy, PAL.petalPinkDark);
    b.set(fx - 1, fy, PAL.petalPink);
    b.set(fx + 1, fy, PAL.petalPink);
    b.set(fx - 1, fy - 1, PAL.petalPink);
    b.set(fx + 1, fy - 1, PAL.petalPink);
    b.set(fx, fy - 2, PAL.petalPink);
    b.set(fx, fy - 1, PAL.petalPink);
    b.set(fx, fy, PAL.petalYellow);
  }
  b.outline(PAL.padDark);
  return prop(name, [b], [Math.round(cx), Math.round(cy)]);
}

export const SCENE_PROPS = [
  prop('sun', sun(), [20, 20]),
  cloud(
    'cloud-a',
    [
      [10, 16, 7],
      [19, 11, 9],
      [30, 10, 10],
      [40, 15, 7],
      [25, 17, 6],
    ],
    50,
    25,
  ),
  cloud(
    'cloud-b',
    [
      [8, 12, 5],
      [15, 9, 7],
      [24, 10, 6],
      [29, 13, 4],
    ],
    36,
    19,
  ),
  cloud(
    'cloud-c',
    [
      [9, 15, 6],
      [17, 11, 8],
      [28, 9, 10],
      [39, 11, 8],
      [48, 15, 6],
      [24, 16, 6],
      [36, 16, 6],
    ],
    58,
    23,
  ),
  cloud(
    'cloud-d',
    [
      [6, 8, 4],
      [11, 6, 5],
      [17, 8, 4],
    ],
    24,
    14,
  ),
  hillsFar(),
  hillsNear(),
  oakTree('tree-oak', 1),
  oakTree('tree-oak-small', 0.72),
  pineTree('tree-pine', 1),
  pineTree('tree-pine-small', 0.7),
  bush('bush-a', null, 1),
  bush('bush-b', PAL.petalPink, 5),
  rock(
    'rock-a',
    [
      [2, 15],
      [3, 8],
      [9, 3],
      [17, 2],
      [24, 7],
      [26, 15],
    ],
    28,
    17,
    true,
  ),
  rock(
    'rock-b',
    [
      [1, 10],
      [3, 4],
      [9, 1],
      [15, 4],
      [16, 10],
    ],
    18,
    12,
    false,
  ),
  reeds('reeds-a', 21, 8, 3),
  reeds('reeds-b', 33, 6, 2),
  reeds('reeds-c', 45, 5, 1),
  grassTuft('grass-a', 4, 11, 8, 4),
  grassTuft('grass-b', 8, 15, 11, 6),
  grassTuft('grass-c', 15, 21, 15, 8),
  flowers('flowers-white', 2, PAL.petalWhite, PAL.petalYellow),
  flowers('flowers-yellow', 6, PAL.petalYellow, PAL.flowerCenter),
  flowers('flowers-pink', 12, PAL.petalPink, PAL.petalYellow),
  lilyPad('lilypad-a', 8, false),
  lilyPad('lilypad-b', 6, false),
  lilyPad('lilypad-flower', 9, true),
];
