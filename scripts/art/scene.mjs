// Scenery props: clouds, hills, trees, bushes, rocks, reeds, grass, flowers
// and lily pads. Every prop is described in world units; the generator renders
// them at 2x for crisp output on high density screens.

import { OUTLINE, PALETTE as C, n, rng, smoothClosedPath, smoothOpenPath } from './common.mjs';

const SW = 2.6; // outline width in world units

/** Union-outlined cluster of circles: outline pass first, fills on top. */
function blob(circles, fill, stroke = OUTLINE, sw = SW) {
  const outline = circles
    .map(
      ([x, y, r]) =>
        `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${stroke}" stroke="${stroke}" stroke-width="${sw * 2}"/>`,
    )
    .join('');
  const body = circles
    .map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"/>`)
    .join('');
  return outline + body;
}

function circles(list, fill, extra = '') {
  return list
    .map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`)
    .join('');
}

// ---------------------------------------------------------------------------
// Clouds

function cloud(name, list) {
  const pad = 6;
  const minX = Math.min(...list.map(([x, , r]) => x - r)) - pad;
  const minY = Math.min(...list.map(([, y, r]) => y - r)) - pad;
  const maxX = Math.max(...list.map(([x, , r]) => x + r)) + pad;
  const maxY = Math.max(...list.map(([, y, r]) => y + r)) + pad;
  const shifted = list.map(([x, y, r]) => [x - minX, y - minY, r]);
  const width = Math.ceil(maxX - minX);
  const height = Math.ceil(maxY - minY);
  const svg =
    blob(shifted, C.cloudShade, C.cloudEdge, 2.5) +
    circles(
      shifted.map(([x, y, r]) => [x - r * 0.06, y - r * 0.16, r * 0.9]),
      C.cloud,
    ) +
    circles(
      shifted
        .filter((_, i) => i % 2 === 0)
        .map(([x, y, r]) => [x - r * 0.3, y - r * 0.45, r * 0.28]),
      '#ffffff',
      'opacity="0.9"',
    );
  return { name, width, height, anchor: [width / 2, height / 2], svg };
}

const CLOUDS = [
  cloud('cloud-a', [
    [70, 100, 40],
    [120, 76, 52],
    [182, 68, 58],
    [238, 94, 42],
    [150, 108, 38],
    [100, 108, 34],
    [208, 110, 32],
  ]),
  cloud('cloud-b', [
    [50, 70, 30],
    [95, 52, 40],
    [145, 60, 34],
    [180, 76, 26],
    [110, 82, 28],
  ]),
  cloud('cloud-c', [
    [60, 90, 34],
    [110, 66, 46],
    [168, 52, 54],
    [226, 64, 44],
    [278, 88, 32],
    [140, 96, 34],
    [214, 98, 32],
    [88, 98, 26],
  ]),
  cloud('cloud-d', [
    [40, 48, 22],
    [72, 36, 28],
    [106, 46, 22],
    [76, 56, 20],
  ]),
];

// ---------------------------------------------------------------------------
// Hills

function hillsFar() {
  const width = 1920;
  const height = 300;
  const ridge = [
    [-40, 190],
    [160, 118],
    [380, 168],
    [620, 92],
    [880, 156],
    [1120, 74],
    [1380, 144],
    [1640, 96],
    [1960, 170],
  ];
  const d = `${smoothOpenPath(ridge)} L 1960 ${height} L -40 ${height} Z`;
  const defs = `<linearGradient id="hf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d3d0"/><stop offset="1" stop-color="#c6e4dc"/></linearGradient>`;
  const svg =
    `<defs>${defs}</defs>` +
    `<path d="${d}" fill="url(#hf)"/>` +
    `<path d="${smoothOpenPath(ridge)}" fill="none" stroke="#e7f5f1" stroke-width="5" stroke-linecap="round" opacity="0.8"/>`;
  return { name: 'hills-far', width, height, anchor: [0, height], svg };
}

function hillsNear() {
  const width = 1920;
  const height = 240;
  const ridge = [
    [-40, 150],
    [140, 104],
    [360, 132],
    [560, 92],
    [820, 140],
    [1040, 110],
    [1280, 138],
    [1500, 96],
    [1720, 124],
    [1960, 100],
  ];
  const rand = rng(7);
  // Sample the ridge height roughly to sit trees on top of it.
  const ridgeY = (x) => {
    for (let i = 0; i < ridge.length - 1; i++) {
      const [x0, y0] = ridge[i];
      const [x1, y1] = ridge[i + 1];
      if (x >= x0 && x <= x1) {
        const t = (x - x0) / (x1 - x0);
        const s = t * t * (3 - 2 * t);
        return y0 + (y1 - y0) * s;
      }
    }
    return ridge[ridge.length - 1][1];
  };
  let trees = '';
  for (let x = 10; x < width; x += 26 + rand() * 40) {
    const y = ridgeY(x) + 6;
    const s = 0.7 + rand() * 0.6;
    if (rand() < 0.45) {
      const h = 46 * s;
      const w = 16 * s;
      trees += `<path d="M ${n(x)} ${n(y - h)} L ${n(x + w)} ${n(y)} L ${n(x - w)} ${n(y)} Z" fill="#4f9a5a" stroke="#4f9a5a" stroke-width="3" stroke-linejoin="round"/>`;
    } else {
      const r = 15 * s;
      trees += `<circle cx="${n(x)}" cy="${n(y - r * 0.9)}" r="${n(r)}" fill="#5ea85d"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 1.2)}" r="${n(r * 0.35)}" fill="#79bf6c"/>`;
    }
  }
  const d = `${smoothOpenPath(ridge)} L 1960 ${height} L -40 ${height} Z`;
  const defs = `<linearGradient id="hn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86c46c"/><stop offset="1" stop-color="#9fd27a"/></linearGradient>`;
  const svg =
    `<defs>${defs}</defs>` +
    trees +
    `<path d="${d}" fill="url(#hn)"/>` +
    `<path d="${smoothOpenPath(ridge)}" fill="none" stroke="#b6e08f" stroke-width="4" stroke-linecap="round"/>`;
  return { name: 'hills-near', width, height, anchor: [0, height], svg };
}

// ---------------------------------------------------------------------------
// Trees and bushes

function oakTree(name, seed, scale) {
  const rand = rng(seed);
  const width = Math.round(240 * scale);
  const height = Math.round(300 * scale);
  const cx = width / 2;
  const base = height - 6;
  const s = scale;
  const trunk = `M ${n(cx - 16 * s)} ${n(base)} C ${n(cx - 12 * s)} ${n(base - 50 * s)} ${n(cx - 10 * s)} ${n(base - 90 * s)} ${n(cx - 14 * s)} ${n(base - 130 * s)} L ${n(cx + 12 * s)} ${n(base - 130 * s)} C ${n(cx + 10 * s)} ${n(base - 90 * s)} ${n(cx + 12 * s)} ${n(base - 50 * s)} ${n(cx + 18 * s)} ${n(base)} Z`;
  const branch = `M ${n(cx + 4 * s)} ${n(base - 100 * s)} Q ${n(cx + 30 * s)} ${n(base - 120 * s)} ${n(cx + 44 * s)} ${n(base - 150 * s)}`;
  const canopy = [
    [cx - 62 * s, 120 * s, 46 * s],
    [cx - 20 * s, 82 * s, 58 * s],
    [cx + 40 * s, 92 * s, 54 * s],
    [cx + 68 * s, 134 * s, 40 * s],
    [cx, 140 * s, 54 * s],
    [cx - 70 * s, 154 * s, 32 * s],
    [cx + 10 * s, 56 * s, 40 * s],
  ];
  const mid = canopy.map(([x, y, r]) => [x - r * 0.12, y - r * 0.14, r * 0.82]);
  const light = canopy
    .filter((_, i) => i % 2 === 1 || i === 0)
    .map(([x, y, r]) => [x - r * 0.32, y - r * 0.36, r * 0.36]);
  let marks = '';
  for (let i = 0; i < 9; i++) {
    const [x, y, r] = canopy[Math.floor(rand() * canopy.length)];
    const mx = x + (rand() - 0.5) * r;
    const my = y + (rand() - 0.2) * r * 0.7;
    marks += `<path d="M ${n(mx - 5 * s)} ${n(my - 3 * s)} Q ${n(mx)} ${n(my + 3 * s)} ${n(mx + 5 * s)} ${n(my - 3 * s)}" stroke="${C.leafDark}" stroke-width="${n(2.4 * s)}" fill="none" stroke-linecap="round"/>`;
  }
  const svg =
    `<ellipse cx="${n(cx)}" cy="${n(base)}" rx="${n(60 * s)}" ry="${n(8 * s)}" fill="#000000" opacity="0.12"/>` +
    `<path d="${trunk}" fill="${C.trunk}" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<path d="M ${n(cx + 2 * s)} ${n(base - 10 * s)} C ${n(cx + 4 * s)} ${n(base - 50 * s)} ${n(cx + 2 * s)} ${n(base - 90 * s)} ${n(cx)} ${n(base - 120 * s)}" stroke="${C.trunkDark}" stroke-width="${n(4 * s)}" fill="none" stroke-linecap="round"/>` +
    `<path d="${branch}" stroke="${OUTLINE}" stroke-width="${n(12 * s)}" fill="none" stroke-linecap="round"/>` +
    `<path d="${branch}" stroke="${C.trunk}" stroke-width="${n(7 * s)}" fill="none" stroke-linecap="round"/>` +
    blob(canopy, C.leafDark) +
    circles(mid, C.leaf) +
    circles(light, C.leafLight, 'opacity="0.85"') +
    marks;
  return { name, width, height, anchor: [cx, base], svg };
}

function pineTree(name, scale) {
  const s = scale;
  const width = Math.round(150 * s);
  const height = Math.round(280 * s);
  const cx = width / 2;
  const base = height - 6;
  const tier = (top, bottom, half) =>
    `M ${n(cx)} ${n(top)} C ${n(cx + half * 0.3)} ${n(top + (bottom - top) * 0.4)} ${n(cx + half * 0.8)} ${n(bottom - 14 * s)} ${n(cx + half)} ${n(bottom)} Q ${n(cx)} ${n(bottom + 10 * s)} ${n(cx - half)} ${n(bottom)} C ${n(cx - half * 0.8)} ${n(bottom - 14 * s)} ${n(cx - half * 0.3)} ${n(top + (bottom - top) * 0.4)} ${n(cx)} ${n(top)} Z`;
  const tiers = [
    [base - 150 * s, base - 30 * s, 66 * s],
    [base - 210 * s, base - 100 * s, 52 * s],
    [base - 268 * s, base - 165 * s, 38 * s],
  ];
  let svg = `<ellipse cx="${n(cx)}" cy="${n(base)}" rx="${n(44 * s)}" ry="${n(7 * s)}" fill="#000000" opacity="0.12"/>`;
  svg += `<rect x="${n(cx - 10 * s)}" y="${n(base - 44 * s)}" width="${n(20 * s)}" height="${n(44 * s)}" rx="${n(4 * s)}" fill="${C.trunk}" stroke="${OUTLINE}" stroke-width="${SW}"/>`;
  for (const [top, bottom, half] of tiers) {
    svg += `<path d="${tier(top, bottom, half)}" fill="#3f8f55" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>`;
    svg += `<path d="M ${n(cx - 4 * s)} ${n(top + 18 * s)} C ${n(cx - half * 0.35)} ${n(top + (bottom - top) * 0.5)} ${n(cx - half * 0.6)} ${n(bottom - 16 * s)} ${n(cx - half * 0.78)} ${n(bottom - 6 * s)}" stroke="#63b46f" stroke-width="${n(7 * s)}" fill="none" stroke-linecap="round" opacity="0.85"/>`;
  }
  return { name, width, height, anchor: [cx, base], svg };
}

function bush(name, seed, flowers) {
  const rand = rng(seed);
  const width = 150;
  const height = 96;
  const base = height - 6;
  const list = [
    [36, base - 26, 26],
    [66, base - 44, 34],
    [102, base - 38, 32],
    [124, base - 22, 22],
    [80, base - 20, 26],
  ];
  let dots = '';
  if (flowers) {
    for (let i = 0; i < 7; i++) {
      const [x, y, r] = list[Math.floor(rand() * list.length)];
      const fx = x + (rand() - 0.5) * r * 1.1;
      const fy = y + (rand() - 0.6) * r * 0.9;
      dots += `<circle cx="${n(fx)}" cy="${n(fy)}" r="4.2" fill="${flowers}" stroke="${OUTLINE}" stroke-width="1.4"/><circle cx="${n(fx)}" cy="${n(fy)}" r="1.4" fill="#ffe27a"/>`;
    }
  }
  const svg =
    `<ellipse cx="${width / 2}" cy="${base}" rx="62" ry="7" fill="#000000" opacity="0.12"/>` +
    blob(list, C.leafDark) +
    circles(
      list.map(([x, y, r]) => [x - r * 0.12, y - r * 0.16, r * 0.8]),
      C.leaf,
    ) +
    circles(
      list.map(([x, y, r]) => [x - r * 0.34, y - r * 0.4, r * 0.3]),
      C.leafLight,
      'opacity="0.85"',
    ) +
    dots;
  return { name, width, height, anchor: [width / 2, base], svg };
}

// ---------------------------------------------------------------------------
// Rocks

function rock(name, points, width, height, mossy) {
  const base = height - 4;
  const d = smoothClosedPath(points);
  const highlight = smoothOpenPath(
    points
      .filter(([, y]) => y < base - 10)
      .slice(0, 3)
      .map(([x, y]) => [x + 6, y + 8]),
  );
  const svg =
    `<ellipse cx="${width / 2}" cy="${base}" rx="${n(width * 0.46)}" ry="5" fill="#000000" opacity="0.15"/>` +
    `<path d="${d}" fill="${C.rock}" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>` +
    `<clipPath id="${name}-c"><path d="${d}"/></clipPath>` +
    `<g clip-path="url(#${name}-c)"><ellipse cx="${n(width * 0.6)}" cy="${n(base)}" rx="${n(width * 0.5)}" ry="${n(height * 0.35)}" fill="${C.rockDark}"/>` +
    (mossy
      ? `<ellipse cx="${n(width * 0.42)}" cy="${n(height * 0.18)}" rx="${n(width * 0.3)}" ry="${n(height * 0.16)}" fill="${C.moss}"/>`
      : '') +
    `</g>` +
    `<path d="${highlight}" stroke="${C.rockLight}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="${d}" fill="none" stroke="${OUTLINE}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  return { name, width, height, anchor: [width / 2, base], svg };
}

const ROCKS = [
  rock(
    'rock-a',
    [
      [8, 62],
      [14, 34],
      [38, 14],
      [70, 10],
      [96, 28],
      [106, 56],
      [96, 66],
      [40, 68],
    ],
    114,
    72,
    true,
  ),
  rock(
    'rock-b',
    [
      [6, 40],
      [16, 18],
      [40, 8],
      [60, 20],
      [66, 40],
      [36, 44],
    ],
    72,
    48,
    false,
  ),
];

// ---------------------------------------------------------------------------
// Reeds, grass and flowers (anchored at their base so they can sway)

function blade(x, base, height, lean, width, fill, stroke = C.reedDark, sw = 1.6) {
  const tipX = x + lean;
  const tipY = base - height;
  const d = `M ${n(x - width / 2)} ${n(base)} Q ${n(x - width / 2 + lean * 0.35)} ${n(base - height * 0.55)} ${n(tipX)} ${n(tipY)} Q ${n(x + width / 2 + lean * 0.45)} ${n(base - height * 0.5)} ${n(x + width / 2)} ${n(base)} Z`;
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

function cattail(x, base, height, lean) {
  const topX = x + lean;
  const topY = base - height;
  const stem = `M ${n(x)} ${n(base)} Q ${n(x + lean * 0.3)} ${n(base - height * 0.5)} ${n(topX)} ${n(topY)}`;
  const headY = topY + 12;
  return (
    `<path d="${stem}" stroke="${OUTLINE}" stroke-width="5.4" fill="none" stroke-linecap="round"/>` +
    `<path d="${stem}" stroke="${C.reed}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
    `<path d="M ${n(topX)} ${n(topY - 6)} L ${n(topX + lean * 0.05)} ${n(topY - 16)}" stroke="${OUTLINE}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<rect x="${n(topX - 6)}" y="${n(headY - 14)}" width="12" height="34" rx="6" transform="rotate(${n(lean * 0.25)} ${n(topX)} ${n(headY)})" fill="${C.cattail}" stroke="${OUTLINE}" stroke-width="2.4"/>` +
    `<rect x="${n(topX - 3)}" y="${n(headY - 10)}" width="3" height="22" rx="1.5" transform="rotate(${n(lean * 0.25)} ${n(topX)} ${n(headY)})" fill="#b07a4e"/>`
  );
}

function reeds(name, seed, count, tails) {
  const rand = rng(seed);
  const width = 120;
  const height = 200;
  const base = height - 4;
  let svg = '';
  const shades = [C.reedDark, C.reed, '#7cc05c'];
  for (let i = 0; i < count; i++) {
    const x = 26 + rand() * (width - 52);
    const h = 80 + rand() * 90;
    const lean = (rand() - 0.5) * 50;
    svg += blade(x, base, h, lean, 7 + rand() * 4, shades[i % shades.length]);
  }
  for (let i = 0; i < tails; i++) {
    const x = 36 + (i / Math.max(1, tails - 1)) * (width - 72);
    svg += cattail(x, base, 140 + rand() * 30, (rand() - 0.5) * 22);
  }
  for (let i = 0; i < 3; i++) {
    const x = 30 + rand() * (width - 60);
    svg += blade(x, base, 50 + rand() * 30, (rand() - 0.5) * 36, 7, '#86c860');
  }
  return { name, width, height, anchor: [width / 2, base], svg };
}

function grassTuft(name, seed, width, height, count) {
  const rand = rng(seed);
  const base = height - 2;
  const shades = ['#4f9a40', '#6db84f', '#86cc5e', '#5aa848'];
  let svg = '';
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = width * 0.2 + t * width * 0.6 + (rand() - 0.5) * 6;
    const h = height * (0.5 + rand() * 0.45) * (1 - Math.abs(t - 0.5) * 0.6);
    const lean = (t - 0.5) * width * 0.7 + (rand() - 0.5) * 8;
    svg += blade(x, base, h, lean, 6 + rand() * 3, shades[i % shades.length], '#3d7f34', 1.3);
  }
  return { name, width, height, anchor: [width / 2, base], svg };
}

function flowers(name, seed, color, center) {
  const rand = rng(seed);
  const width = 70;
  const height = 60;
  const base = height - 2;
  let svg = '';
  for (let i = 0; i < 5; i++) {
    const x = 12 + i * 11 + (rand() - 0.5) * 6;
    svg += blade(x, base, 16 + rand() * 10, (rand() - 0.5) * 12, 5, '#6db84f', '#3d7f34', 1.2);
  }
  for (let i = 0; i < 3; i++) {
    const x = 16 + i * 19 + (rand() - 0.5) * 6;
    const y = base - 28 - rand() * 16;
    svg += `<path d="M ${n(x)} ${n(base)} Q ${n(x + 3)} ${n((y + base) / 2)} ${n(x)} ${n(y)}" stroke="#3d7f34" stroke-width="2.2" fill="none"/>`;
    let petals = '';
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      petals += `<ellipse cx="${n(x + Math.cos(a) * 5)}" cy="${n(y + Math.sin(a) * 5)}" rx="4.4" ry="4.4" fill="${color}" stroke="${OUTLINE}" stroke-width="1.3"/>`;
    }
    svg +=
      petals +
      `<circle cx="${n(x)}" cy="${n(y)}" r="3.6" fill="${center}" stroke="${OUTLINE}" stroke-width="1.3"/>`;
  }
  return { name, width, height, anchor: [width / 2, base], svg };
}

// ---------------------------------------------------------------------------
// Lily pads (anchored at their centre; they float on the lake)

function lilyPad(name, rx, withFlower, notchAngle) {
  const ry = rx * 0.4;
  const width = Math.ceil(rx * 2 + 12);
  const height = Math.ceil(ry * 2 + (withFlower ? 40 : 12));
  const cx = width / 2;
  const cy = height - ry - 6;
  const a0 = notchAngle - 0.22;
  const a1 = notchAngle + 0.22;
  const p = (a, k = 1) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  const [x0, y0] = p(a1);
  const [x1, y1] = p(a0);
  const pad = `M ${n(cx)} ${n(cy)} L ${n(x0)} ${n(y0)} A ${n(rx)} ${n(ry)} 0 1 1 ${n(x1)} ${n(y1)} Z`;
  let veins = '';
  for (let k = 1; k < 7; k++) {
    const [vx, vy] = p(notchAngle + (k / 7) * Math.PI * 2, 0.78);
    veins += `<path d="M ${n(cx)} ${n(cy)} L ${n(vx)} ${n(vy)}" stroke="${C.padLight}" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>`;
  }
  let svg =
    `<ellipse cx="${n(cx)}" cy="${n(cy + 3)}" rx="${n(rx)}" ry="${n(ry)}" fill="#0c3d5c" opacity="0.18"/>` +
    `<path d="${pad}" fill="${C.pad}" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<ellipse cx="${n(cx - rx * 0.25)}" cy="${n(cy - ry * 0.25)}" rx="${n(rx * 0.45)}" ry="${n(ry * 0.4)}" fill="${C.padLight}" opacity="0.45"/>` +
    veins;
  if (withFlower) {
    const fx = cx + rx * 0.1;
    const fy = cy - 4;
    const petal = (ang, len, fill) =>
      `<path d="M ${n(fx)} ${n(fy)} Q ${n(fx + Math.cos(ang - 0.35) * len * 0.7)} ${n(fy + Math.sin(ang - 0.35) * len * 0.7)} ${n(fx + Math.cos(ang) * len)} ${n(fy + Math.sin(ang) * len)} Q ${n(fx + Math.cos(ang + 0.35) * len * 0.7)} ${n(fy + Math.sin(ang + 0.35) * len * 0.7)} ${n(fx)} ${n(fy)} Z" fill="${fill}" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>`;
    const back = [-2.4, -1.9, -1.25, -0.7].map((a) => petal(a, 22, C.petalDark)).join('');
    const front = [-2.75, -2.15, -1.57, -1.0, -0.4].map((a) => petal(a, 26, C.petal)).join('');
    svg +=
      back +
      front +
      `<ellipse cx="${n(fx)}" cy="${n(fy - 3)}" rx="6" ry="3.5" fill="#ffd54a" stroke="${OUTLINE}" stroke-width="1.4"/>`;
  }
  return { name, width, height, anchor: [cx, cy], svg };
}

export const SCENE_PROPS = [
  ...CLOUDS,
  hillsFar(),
  hillsNear(),
  oakTree('tree-oak', 3, 1),
  oakTree('tree-oak-small', 11, 0.72),
  pineTree('tree-pine', 1),
  pineTree('tree-pine-small', 0.7),
  bush('bush-a', 5, null),
  bush('bush-b', 9, '#ff8fb0'),
  ...ROCKS,
  reeds('reeds-a', 21, 9, 3),
  reeds('reeds-b', 33, 7, 2),
  reeds('reeds-c', 45, 6, 1),
  grassTuft('grass-a', 4, 60, 40, 5),
  grassTuft('grass-b', 8, 80, 56, 7),
  grassTuft('grass-c', 15, 110, 72, 9),
  flowers('flowers-white', 2, '#ffffff', '#ffc93c'),
  flowers('flowers-yellow', 6, '#ffd84d', '#e8862a'),
  flowers('flowers-pink', 12, '#ff9fc0', '#ffe27a'),
  lilyPad('lilypad-a', 34, false, -0.6),
  lilyPad('lilypad-b', 24, false, 2.2),
  lilyPad('lilypad-flower', 36, true, 0.4),
];
