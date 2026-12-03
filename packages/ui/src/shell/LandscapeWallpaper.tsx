import { lazy, Suspense } from 'react';
import { ImageWallpaper } from './ImageWallpaper';
import type { WallpaperMedia } from './MediaWallpaper';

export interface LandscapeMedia {
  kind: 'forest' | 'grassland' | 'galaxy';
  assets: Readonly<Record<string, string>>;
}

const scenes = {
  forest: lazy(() => import('./wallpapers/ForestScene').then((module) => ({ default: module.ForestScene }))),
  grassland: lazy(() => import('./wallpapers/GrasslandScene').then((module) => ({ default: module.GrasslandScene }))),
  galaxy: lazy(() => import('./wallpapers/GalaxyScene').then((module) => ({ default: module.GalaxyScene }))),
};

export function landscapeAssetKeys(kind: LandscapeMedia['kind']): string[] {
  if (kind === 'forest') return ['forest'];
  if (kind === 'galaxy') return ['galaxy-day', 'galaxy-night'];
  const layers = [
    'grassland',
    ...[0, 1, 2, 3].map((index) => `grassland-grass-${index}`),
    ...['cow-main', 'cow-far', 'cow-small', 'sheep-left', 'sheep-center', 'sheep-right'].map(
      (name) => `grassland-${name}`,
    ),
  ];
  return layers.flatMap((layer) => [`${layer}-day`, `${layer}-night`]);
}

export function validLandscapeMedia(
  value: LandscapeMedia | undefined,
  validPath: (path: string) => boolean,
): value is LandscapeMedia {
  return (
    !!value &&
    ['forest', 'grassland', 'galaxy'].includes(value.kind) &&
    !!value.assets &&
    Object.keys(value.assets).length === landscapeAssetKeys(value.kind).length &&
    landscapeAssetKeys(value.kind).every(
      (key) => typeof value.assets[key] === 'string' && validPath(value.assets[key]!),
    )
  );
}

export function LandscapeWallpaper({
  media,
  motion,
  onReady,
}: {
  media: Extract<WallpaperMedia, { effect: 'landscape' }>;
  motion: boolean;
  onReady?: (source?: string) => void;
}) {
  const Scene = scenes[media.landscape.kind];
  return (
    <div className="ds-wallpaper-media">
      <ImageWallpaper
        media={{ effect: 'image', light: media.light, dark: media.dark }}
        motion={motion}
        onReady={onReady}
      />
      <Suspense fallback={null}>
        <Scene animated={motion} assets={media.landscape.assets} />
      </Suspense>
    </div>
  );
}
