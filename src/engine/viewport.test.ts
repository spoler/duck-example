import { describe, expect, it } from 'vitest';
import { MAX_PIXEL_RATIO, fitViewport } from './viewport';

describe('fitViewport', () => {
  it('fits a 16:9 world into a wide window (pillarbox)', () => {
    const v = fitViewport(2560, 1080, 1920, 1080, 1);
    expect(v.cssWidth).toBe(1920);
    expect(v.cssHeight).toBe(1080);
    expect(v.scale).toBeCloseTo(1);
  });

  it('fits a 16:9 world into a tall window (letterbox)', () => {
    const v = fitViewport(960, 1200, 1920, 1080, 1);
    expect(v.cssWidth).toBe(960);
    expect(v.cssHeight).toBe(540);
    expect(v.scale).toBeCloseTo(0.5);
  });

  it('renders at device pixel ratio, capped', () => {
    const retina = fitViewport(1920, 1080, 1920, 1080, 2);
    expect(retina.pixelWidth).toBe(3840);
    expect(retina.scale).toBeCloseTo(2);
    const extreme = fitViewport(1920, 1080, 1920, 1080, 4);
    expect(extreme.pixelWidth).toBe(1920 * MAX_PIXEL_RATIO);
  });

  it('never produces an empty canvas', () => {
    const v = fitViewport(0, 0, 1920, 1080, 0);
    expect(v.pixelWidth).toBeGreaterThanOrEqual(1);
    expect(v.pixelHeight).toBeGreaterThanOrEqual(1);
  });
});
