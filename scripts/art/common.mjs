// Shared palette and tiny SVG helpers for the art generator.

export const OUTLINE = '#2d2a32';

export const PALETTE = {
  outline: OUTLINE,
  // Duck (cartoon mallard drake)
  duckBody: '#e3dccd',
  duckBodyShade: '#c9bfae',
  duckWing: '#9a8670',
  duckWingDark: '#76644f',
  duckWingLight: '#b9a68d',
  duckWingFar: '#7f6d59',
  duckSpeculum: '#3d63d9',
  duckChest: '#a4532f',
  duckChestShade: '#86412a',
  duckHead: '#2f9e64',
  duckHeadLight: '#5ccb8d',
  duckTail: '#f7f4ec',
  duckBill: '#f6c343',
  duckBillShade: '#d9a227',
  duckLeg: '#f39a2b',
  duckLegFar: '#d9801c',
  // Scenery
  leaf: '#5fae4e',
  leafDark: '#3f8a3c',
  leafLight: '#8fd06a',
  trunk: '#8a5a3b',
  trunkDark: '#6b4329',
  rock: '#a7a9b4',
  rockDark: '#858896',
  rockLight: '#cdd0d8',
  moss: '#7fb956',
  reed: '#6aa84f',
  reedDark: '#4b8a3c',
  cattail: '#8b5a35',
  cattailDark: '#6b4227',
  pad: '#4f9f4a',
  padDark: '#3a7d39',
  padLight: '#78c46a',
  petal: '#ffb3c9',
  petalDark: '#f2879f',
  cloud: '#ffffff',
  cloudShade: '#dce9f6',
  cloudEdge: '#b7cfe6',
};

/** Format a number compactly for SVG output. */
export const n = (v) => (Math.round(v * 100) / 100).toString();

export const deg = (r) => (r * 180) / Math.PI;
export const rad = (d) => (d * Math.PI) / 180;

/** Wrap inner SVG markup into a standalone SVG document. */
export function svgDoc(width, height, inner, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${
    defs ? `<defs>${defs}</defs>` : ''
  }${inner}</svg>`;
}

/** Deterministic pseudo random generator so assets are reproducible. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Closed smooth path (Catmull-Rom converted to cubic Bezier) through points. */
export function smoothClosedPath(points) {
  const len = points.length;
  let d = `M ${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < len; i++) {
    const p0 = points[(i - 1 + len) % len];
    const p1 = points[i];
    const p2 = points[(i + 1) % len];
    const p3 = points[(i + 2) % len];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return `${d} Z`;
}

/** Open smooth path through points. */
export function smoothOpenPath(points) {
  let d = `M ${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return d;
}
