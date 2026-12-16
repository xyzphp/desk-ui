import type { AquariumSpecies } from './aquarium';

// Local coordinates in the rendered sprite, relative to its centre.
const lips: Record<AquariumSpecies, readonly [number, number]> = {
  cardinalfish: [108, 13], chromis: [108, -3], anthias_pink: [108, 24], damselfish: [108, 0],
  blue_tang: [-108, 22], yellow_tang: [108, 34], wrasse: [108, 1], butterflyfish: [94, 10],
  yellow_goby: [108, -9], clownfish: [108, 1],
};

const vectorLips = [108, 3] as const;
export const breathDuration = 0.84;
const releaseTimes = [0.18, 0.39, 0.6] as const;

export function mouthPose(type: AquariumSpecies, time: number, vector = false) {
  const [x, y] = vector ? vectorLips : lips[type];
  const open = time > 0 && time < breathDuration ? Math.sin(time * Math.PI / breathDuration) : 0;
  return { x, y, open };
}

// Crossing a threshold releases a bubble once, even when a frame skips over the exact instant.
export function breathBubble(previous: number, current: number, size: number) {
  if (current <= 0 || current <= previous) return 0;
  const radius = 3.4 + size * 7;
  if (previous < releaseTimes[0] && current >= releaseTimes[0]) return radius;
  if (previous < releaseTimes[1] && current >= releaseTimes[1]) return radius * 0.74;
  if (size > 0.45 && previous < releaseTimes[2] && current >= releaseTimes[2]) return radius * 0.55;
  return 0;
}

export function bubbleOrigin(fish: { x: number; y: number; size: number; flip: number; pitch: number }, mouth: { x: number; y: number }) {
  const dx = (mouth.x + Math.sign(mouth.x) * 5) * fish.size * fish.flip;
  const dy = mouth.y * fish.size;
  const cos = Math.cos(fish.pitch);
  const sin = Math.sin(fish.pitch);
  return { x: fish.x + dx * cos - dy * sin, y: fish.y + dx * sin + dy * cos };
}
