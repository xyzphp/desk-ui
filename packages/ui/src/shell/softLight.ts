export const softLightDefaults = {
  gradientStyle: 'soft',
  gradientPalette: 'spectrum',
  gradientStrength: 8,
  spotMotion: 'slow',
  spotCount: 5,
  spotSize: 100,
  spotLayout: 'scattered',
} as const;

export interface SpotSettings {
  spotMotion: 'still' | 'slow' | 'normal';
  spotCount: number;
  spotSize: number;
  spotLayout: 'scattered' | 'edges';
}

export interface SoftLightOptions extends SpotSettings {
  gradientPalette: 'accent' | 'custom' | 'spectrum';
  gradientStrength: number;
  gradientStart?: string;
  gradientEnd?: string;
}

const softColors = Array.from({ length: 6 }, (_, index) => 'var(--ds-spot-' + (index + 1) + ')');

// 依次为中心坐标、横纵半径和相对亮度。增加数量时已有光斑保持原位。
const spotLayouts = {
  scattered: [
    [33, 18, 34, 44, 3.8], [62, 49, 25, 32, 2.6], [90, 97, 29, 38, 3.3],
    [65, 36, 21, 26, 1.9], [48, 32, 24, 29, 1.2], [8, 82, 26, 31, 2],
  ],
  edges: [
    [4, 4, 48, 58, 3], [91, 0, 42, 52, 2.6], [96, 94, 40, 52, 2.8],
    [18, 102, 42, 48, 2], [48, 0, 32, 36, 1.6], [0, 54, 30, 34, 2],
  ],
} as const;

function boundedSpotValue(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

export function normalizeSoftLight(value: Partial<Record<keyof SoftLightOptions, unknown>>) {
  return {
    spotMotion: value.spotMotion === 'still' || value.spotMotion === 'normal' ? value.spotMotion : softLightDefaults.spotMotion,
    spotLayout: value.spotLayout === 'edges' ? 'edges' as const : 'scattered' as const,
    spotCount: boundedSpotValue(value.spotCount, 2, 6, softLightDefaults.spotCount),
    spotSize: boundedSpotValue(value.spotSize, 60, 140, softLightDefaults.spotSize),
    gradientPalette: value.gradientPalette === 'accent' || value.gradientPalette === 'custom'
      ? value.gradientPalette : softLightDefaults.gradientPalette,
    gradientStrength: boundedSpotValue(value.gradientStrength, 1, 10, softLightDefaults.gradientStrength),
  } satisfies SoftLightOptions;
}

export function softLightBackground(preferences: Partial<SoftLightOptions> = {}) {
  const tint = (color: string, amount: number) => 'color-mix(in srgb, ' + color + ' ' + amount + '%, transparent)';
  const validColor = (color?: string) => color && /^#[a-f0-9]{6}$/i.test(color) ? color : 'var(--accent)';
  const gradientStart = validColor(preferences.gradientStart);
  const gradientEnd = validColor(preferences.gradientEnd);
  const { spotLayout, spotCount, spotSize, gradientPalette, gradientStrength } = normalizeSoftLight(preferences);
  const colors = gradientPalette === 'spectrum' ? softColors : gradientPalette === 'custom' ? [gradientStart, gradientEnd] : ['var(--accent)'];
  // Overscan leaves room to move without exposing a hard edge.
  const position = (center: number) => Math.round((center + 15) * 1000 / 13) / 100;
  const radius = (size: number) => Math.round(size * spotSize / 1.3) / 100 + '%';
  const layers = spotLayouts[spotLayout].slice(0, spotCount);
  const spots = layers.map(([x, y, w, h, weight], index) => {
    const color = colors[index % colors.length]!;
    const amount = Math.round(weight * gradientStrength * 10) / 10;
    const shape = `ellipse ${radius(w)} ${radius(h)} at ${position(x)}% ${position(y)}%`;
    const stops = `${tint(color, amount)}, ${tint(color, amount / 2)} 45%, transparent`;
    return `radial-gradient(${shape}, ${stops}) center / 130% 130% no-repeat`;
  });
  return [...spots, 'var(--bg-win)'].join(', ');
}

export function softLightMotion({ contentGradient = true, gradientStyle = 'soft', spotMotion = 'slow' }: {
  contentGradient?: boolean;
  gradientStyle?: string;
  spotMotion?: SpotSettings['spotMotion'];
} = {}) {
  if (!contentGradient || gradientStyle !== 'soft' || spotMotion === 'still') return 'none';
  return 'ds-spot-drift ' + (spotMotion === 'normal' ? '24s' : '48s') + ' ease-in-out infinite';
}
