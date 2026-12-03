import { describe, expect, it } from 'vitest';
import { clientToWorld, fitViewport } from './viewport';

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

describe('clientToWorld', () => {
  const rect = { left: 100, top: 50, width: 960, height: 540 };

  it('maps the pointer to the world pixel under it', () => {
    expect(clientToWorld(100, 50, rect, 480, 270)).toEqual({ x: 0, y: 0 });
    expect(clientToWorld(100 + 2 * 10 + 1, 50 + 2 * 20 + 1, rect, 480, 270)).toEqual({
      x: 10,
      y: 20,
    });
    expect(clientToWorld(1059, 589, rect, 480, 270)).toEqual({ x: 479, y: 269 });
  });

  it('returns null outside the stage', () => {
    expect(clientToWorld(99, 100, rect, 480, 270)).toBeNull();
    expect(clientToWorld(1060, 100, rect, 480, 270)).toBeNull();
    expect(clientToWorld(200, 590, rect, 480, 270)).toBeNull();
  });
});
