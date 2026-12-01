export interface Vec2 {
  x: number;
  y: number;
}

export type Polygon = readonly Vec2[];

/**
 * Samples a closed Catmull-Rom spline through `points`, producing a smooth
 * polygon that is used both for drawing and for hit tests.
 */
export function sampleClosedSpline(points: Polygon, samplesPerSegment = 16): Vec2[] {
  const out: Vec2[] = [];
  const len = points.length;
  if (len < 3) return points.map((p) => ({ ...p }));
  for (let i = 0; i < len; i++) {
    const p0 = points[(i - 1 + len) % len]!;
    const p1 = points[i]!;
    const p2 = points[(i + 1) % len]!;
    const p3 = points[(i + 2) % len]!;
    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x:
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y:
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  return out;
}

/** Even-odd ray casting test. */
export function pointInPolygon(p: Vec2, polygon: Polygon): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** Shortest distance from a point to the outline of a polygon. */
export function distanceToPolygonEdge(p: Vec2, polygon: Polygon): number {
  let best = Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j]!;
    const b = polygon[i]!;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    const t =
      lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
    const dx = a.x + abx * t - p.x;
    const dy = a.y + aby * t - p.y;
    best = Math.min(best, Math.hypot(dx, dy));
  }
  return best;
}

/** Point at fraction `t` (0..1) of the way around a closed polygon's perimeter. */
export function pointAlongPolygon(polygon: Polygon, t: number): Vec2 {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % polygon.length]!;
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    lengths.push(l);
    total += l;
  }
  let target = (((t % 1) + 1) % 1) * total;
  for (let i = 0; i < polygon.length; i++) {
    const l = lengths[i]!;
    if (target <= l) {
      const a = polygon[i]!;
      const b = polygon[(i + 1) % polygon.length]!;
      const k = l === 0 ? 0 : target / l;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    target -= l;
  }
  return { ...polygon[0]! };
}

export function polygonBounds(polygon: Polygon): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of polygon) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}

/** Adds a closed polygon to the current canvas path. */
export function tracePolygon(ctx: CanvasRenderingContext2D, polygon: Polygon): void {
  const first = polygon[0];
  if (!first) return;
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < polygon.length; i++) {
    const p = polygon[i]!;
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}
