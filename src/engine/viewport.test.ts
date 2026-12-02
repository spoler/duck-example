import { describe, expect, it } from 'vitest';
import { clientToWorld, fitViewport } from './viewport';

describe('clientToWorld', () => {
  const rect = { left: 100, top: 50, width: 960, height: 540 }; // 2x scale

  it('maps pointer positions to whole world pixels at any whole-number scale', () => {
    expect(clientToWorld(100, 50, rect, 480, 270)).toEqual({ x: 0, y: 0 });
    expect(clientToWorld(101, 51, rect, 480, 270)).toEqual({ x: 0, y: 0 });
    expect(clientToWorld(102, 52, rect, 480, 270)).toEqual({ x: 1, y: 1 });
    expect(clientToWorld(1059, 589, rect, 480, 270)).toEqual({ x: 479, y: 269 });
    const big = { left: 0, top: 0, width: 1920, height: 1080 }; // 4x scale
    expect(clientToWorld(1000, 500, big, 480, 270)).toEqual({ x: 250, y: 125 });
  });

  it('works at the fractional scale used in small windows', () => {
    const small = { left: 0, top: 0, width: 240, height: 135 };
    expect(clientToWorld(120, 67, small, 480, 270)).toEqual({ x: 240, y: 134 });
  });

  it('returns null outside the stage', () => {
    expect(clientToWorld(99, 100, rect, 480, 270)).toBeNull();
    expect(clientToWorld(1060, 100, rect, 480, 270)).toBeNull();
    expect(clientToWorld(500, 590, rect, 480, 270)).toBeNull();
    expect(clientToWorld(5, 5, { left: 0, top: 0, width: 0, height: 0 }, 480, 270)).toBeNull();
  });
});

describe('fitViewport', () => {
  it('uses the largest whole-number scale in device pixels', () => {
    const v = fitViewport(1920, 1080, 480, 270, 2);
    expect(v.pixelScale).toBe(8);
    expect(v.cssWidth).toBe(1920);
    expect(v.cssHeight).toBe(1080);
  });

  it('letterboxes instead of stretching to a fractional scale', () => {
    const v = fitViewport(1440, 900, 480, 270, 2);
    expect(v.pixelScale).toBe(6);
    expect(v.cssWidth).toBe(1440);
    expect(v.cssHeight).toBe(810);
  });

  it('keeps pixels square on a 1x screen with an odd window size', () => {
    const v = fitViewport(1300, 1000, 480, 270, 1);
    expect(v.pixelScale).toBe(2);
    expect(v.cssWidth).toBe(960);
    expect(v.cssHeight).toBe(540);
  });

  it('falls back to a fractional scale when the window is smaller than the stage', () => {
    const v = fitViewport(240, 400, 480, 270, 1);
    expect(v.pixelScale).toBeCloseTo(0.5);
    expect(v.cssWidth).toBeCloseTo(240);
  });

  it('never produces an empty stage', () => {
    const v = fitViewport(0, 0, 480, 270, 0);
    expect(v.cssWidth).toBeGreaterThan(0);
    expect(v.cssHeight).toBeGreaterThan(0);
  });
});
