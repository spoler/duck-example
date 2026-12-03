import { describe, expect, it } from 'vitest';
import { DUCK_ANIMATIONS } from '../generated/assets';
import { frameAt } from './sprite';

describe('frameAt', () => {
  const walk = DUCK_ANIMATIONS.walk;

  it('advances at the animation fps and loops', () => {
    expect(frameAt(walk, 0)).toBe(0);
    expect(frameAt(walk, 1 / walk.fps)).toBe(1);
    expect(frameAt(walk, walk.frames / walk.fps)).toBe(0);
  });

  it('holds the last frame when not looping', () => {
    expect(frameAt(walk, 100, false)).toBe(walk.frames - 1);
  });
});

describe('generated duck animations', () => {
  it('provides walk, swim and fly cycles with sane anchors', () => {
    for (const name of ['walk', 'swim', 'fly', 'idle'] as const) {
      const anim = DUCK_ANIMATIONS[name];
      expect(anim.frames).toBeGreaterThan(1);
      expect(anim.anchorX).toBeGreaterThan(0);
      expect(anim.anchorX).toBeLessThan(anim.frameWidth);
      expect(anim.anchorY).toBeGreaterThan(0);
      expect(anim.anchorY).toBeLessThanOrEqual(anim.frameHeight);
    }
  });
});
