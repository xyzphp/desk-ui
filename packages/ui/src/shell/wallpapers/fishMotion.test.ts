import { expect, it } from 'vitest';
import { breathBubble, breathDuration, bubbleOrigin, mouthPose } from './fishMotion';

it('keeps bubbles on the leading edge for opposite sprite orientations and pitched turns', () => {
  const fish = { x: 500, y: 400, flip: 1, pitch: 0, size: 0.5 };
  const blue = mouthPose('blue_tang', breathDuration / 2);
  const clown = mouthPose('clownfish', breathDuration / 2);
  expect(bubbleOrigin(fish, blue).x).toBeLessThan(fish.x);
  expect(bubbleOrigin(fish, clown).x).toBeGreaterThan(fish.x);
  const mirrored = bubbleOrigin({ ...fish, flip: -1, pitch: -0.3 }, blue);
  expect(mirrored.x).toBeGreaterThan(fish.x);
  expect(mirrored.y).toBeLessThan(fish.y);
  expect(blue.open).toBeCloseTo(1);
  expect(mouthPose('blue_tang', breathDuration).open).toBe(0);
});

it('emits a short trail once per breath at different frame rates, only while the jaw is open', () => {
  for (const dt of [1 / 45, 1 / 30, 0.05]) {
    const radii = [];
    for (let t = -0.2; t < 1; t += dt) {
      const radius = breathBubble(t, t + dt, 0.8);
      if (!radius) continue;
      expect(mouthPose('blue_tang', t + dt, true).open).toBeGreaterThan(0.5);
      radii.push(radius);
    }
    expect(radii).toHaveLength(3);
    expect(radii[0]).toBeGreaterThan(radii[1]!);
    expect(radii[1]).toBeGreaterThan(radii[2]!);
  }
  expect(breathBubble(0.4, -0.1, 0.8)).toBe(0);
});

it('uses the same leading lip for all vector fish including a mirrored blue tang', () => {
  const fish = { x: 600, y: 320, flip: -1, pitch: 0, size: 0.8 };
  const mouth = mouthPose('blue_tang', 0.34, true);
  expect(bubbleOrigin(fish, mouth)).toEqual(bubbleOrigin(fish, mouthPose('clownfish', 0.34, true)));
  expect(bubbleOrigin(fish, mouth).x).toBeLessThan(fish.x - 108 * fish.size);
});
