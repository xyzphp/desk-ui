import { describe, expect, it } from 'vitest';
import { validWallpaperMedia } from '../MediaWallpaper';
import { aquariumSpecies, normalizeAquariumOptions } from './aquarium';

describe('aquarium options', () => {
  it('limits saved options to the installed species and restores bounded defaults', () => {
    expect(normalizeAquariumOptions({
      fishSpecies: ['clownfish', 'shark', 'clownfish'], fishCount: 1000, bubbleSize: 0, bubbleDensity: -1,
    }, ['clownfish'])).toEqual({ fishSpecies: ['clownfish'], fishCount: 18, bubbleSize: 100, bubbleDensity: 55 });
    expect(normalizeAquariumOptions({ fishSpecies: [], fishCount: 1, bubbleSize: 200, bubbleDensity: 0 }))
      .toEqual({ fishSpecies: aquariumSpecies, fishCount: 1, bubbleSize: 200, bubbleDensity: 0 });
  });

  it('keeps explicit playback modes and ignores unknown modes in older media', () => {
    expect(normalizeAquariumOptions({ performanceMode: 'eco' }).performanceMode).toBe('eco');
    expect(normalizeAquariumOptions({ performanceMode: 'invalid' }).performanceMode).toBeUndefined();
  });

  it('rejects foreign sprite sources, repeated species and invalid density', () => {
    const aquarium = { fishSpecies: ['clownfish'] as const, fishCount: 18, bubbleSize: 100, bubbleDensity: 55,
      sprites: { clownfish: '/media/fish.webp' } };
    const media = { effect: 'aquarium' as const, light: { poster: '/media/day.jpg' }, dark: { poster: '/media/night.jpg' }, aquarium };
    expect(validWallpaperMedia(media)).toBe(true);
    expect(validWallpaperMedia({ ...media, aquarium: { ...aquarium, bubbleDensity: 0 } })).toBe(true);
    expect(validWallpaperMedia({ ...media, aquarium: { ...aquarium, bubbleDensity: 101 } })).toBe(false);
    expect(validWallpaperMedia({ ...media, aquarium: { ...aquarium, fishSpecies: ['clownfish', 'clownfish'] } })).toBe(false);
    expect(validWallpaperMedia({ ...media, aquarium: { ...aquarium, sprites: { clownfish: '//example.com/fish.webp' } } })).toBe(false);
  });
});
