export const aquariumSpecies = [
  'cardinalfish', 'chromis', 'anthias_pink', 'damselfish', 'blue_tang',
  'yellow_tang', 'wrasse', 'butterflyfish', 'yellow_goby', 'clownfish',
] as const;

export type AquariumSpecies = (typeof aquariumSpecies)[number];
export type AquariumSprites = Partial<Record<AquariumSpecies, string>>;

export interface AquariumOptions {
  fishSpecies: readonly AquariumSpecies[];
  fishCount: number;
  performanceMode?: 'eco' | 'balanced' | 'smooth';
  /** Bubble radius as a percentage of the original size. */
  bubbleSize: number;
  /** Number of ambient bubbles. Zero also disables click and mouth bubbles. */
  bubbleDensity: number;
}

export const defaultAquariumOptions: AquariumOptions = {
  fishSpecies: aquariumSpecies,
  fishCount: 18,
  bubbleSize: 100,
  bubbleDensity: 55,
};

export function normalizeAquariumOptions(value: unknown, available: readonly AquariumSpecies[] = aquariumSpecies): AquariumOptions {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const species = available.filter((species) => Array.isArray(raw.fishSpecies) && raw.fishSpecies.includes(species));
  const bounded = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
  return {
    ...(raw.performanceMode === 'eco' || raw.performanceMode === 'smooth' || raw.performanceMode === 'balanced'
      ? { performanceMode: raw.performanceMode } : {}),
    fishSpecies: species.length ? species : available,
    fishCount: bounded(raw.fishCount, 1, 48, 18),
    bubbleSize: bounded(raw.bubbleSize, 50, 200, 100),
    bubbleDensity: bounded(raw.bubbleDensity, 0, 100, 55),
  };
}
