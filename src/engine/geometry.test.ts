import { describe, expect, it } from 'vitest';
import {
  distanceToPolygonEdge,
  pointAlongPolygon,
  pointInPolygon,
  polygonBounds,
  sampleClosedSpline,
} from './geometry';

const square = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
];

describe('pointInPolygon', () => {
  it('detects inside and outside points', () => {
    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
    expect(pointInPolygon({ x: 15, y: 5 }, square)).toBe(false);
    expect(pointInPolygon({ x: -1, y: -1 }, square)).toBe(false);
  });
});

describe('distanceToPolygonEdge', () => {
  it('measures the distance to the nearest edge', () => {
    expect(distanceToPolygonEdge({ x: 5, y: 2 }, square)).toBeCloseTo(2);
    expect(distanceToPolygonEdge({ x: 13, y: 5 }, square)).toBeCloseTo(3);
  });
});

describe('pointAlongPolygon', () => {
  it('walks the perimeter', () => {
    expect(pointAlongPolygon(square, 0)).toEqual({ x: 0, y: 0 });
    expect(pointAlongPolygon(square, 0.125)).toEqual({ x: 5, y: 0 });
    expect(pointAlongPolygon(square, 0.5)).toEqual({ x: 10, y: 10 });
    expect(pointAlongPolygon(square, 1.125)).toEqual({ x: 5, y: 0 });
  });
});

describe('sampleClosedSpline', () => {
  it('passes through the control points', () => {
    const sampled = sampleClosedSpline(square, 8);
    expect(sampled).toHaveLength(32);
    expect(sampled[0]).toEqual({ x: 0, y: 0 });
    expect(sampled[8]).toEqual({ x: 10, y: 0 });
  });

  it('stays roughly within the control polygon bounds', () => {
    const b = polygonBounds(sampleClosedSpline(square, 16));
    expect(b.minX).toBeGreaterThan(-3);
    expect(b.maxX).toBeLessThan(13);
  });
});
