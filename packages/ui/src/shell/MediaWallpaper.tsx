import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLatest } from '../foundation/useLatest';
import { lcg, useSceneState } from './wallpapers/useSceneState';
import {
  aquariumSpecies,
  normalizeAquariumOptions,
  type AquariumOptions,
  type AquariumSprites,
} from './wallpapers/aquarium';
import { ImageWallpaper } from './ImageWallpaper';
import { LandscapeWallpaper, validLandscapeMedia, type LandscapeMedia } from './LandscapeWallpaper';

const AquariumScene = lazy(() =>
  import('./wallpapers/AquariumScene').then((module) => ({ default: module.AquariumScene })),
);

interface MediaStill {
  poster: string;
  video?: never;
}

type MediaClip = { poster: string; video: string };

export type RainDensity = 'sparse' | 'normal' | 'dense';

export type WallpaperMedia =
  | {
      light: MediaStill;
      dark: MediaStill;
      effect: 'landscape';
      landscape: LandscapeMedia;
      nightTint?: boolean;
      aquarium?: never;
      overlay?: never;
      rainEnabled?: never;
      rainDensity?: never;
    }
  | {
      light: MediaStill;
      dark: MediaStill;
      effect: 'image';
      nightTint?: boolean;
      overlay?: never;
      rainEnabled?: never;
      rainDensity?: never;
      aquarium?: never;
    }
  | {
      light: MediaClip;
      dark: MediaClip;
      effect?: never;
      nightTint?: never;
      overlay?: never;
      rainEnabled?: never;
      rainDensity?: never;
      aquarium?: never;
    }
  | {
      light: MediaStill;
      dark: MediaStill;
      effect: 'rain';
      nightTint?: boolean;
      overlay?: string;
      rainEnabled?: boolean;
      rainDensity?: RainDensity;
      aquarium?: never;
    }
  | {
      light: MediaStill;
      dark: MediaStill;
      effect: 'aquarium';
      nightTint?: boolean;
      aquarium: AquariumOptions & { sprites: AquariumSprites; vectorFish?: boolean };
      overlay?: never;
      rainEnabled?: never;
      rainDensity?: never;
    };

// Host media uses same-origin paths or browser-created Blob URLs. Incomplete or external sources fall back.
const localPath = /^\/[\w.-]+(?:\/[\w.-]+)*(?:\?(?:[\w=&.-]|%[0-9a-fA-F]{2})+)?$/;
const blobPath = /^blob:(?:null|https?:\/\/[^\u0000-\u0020"'\\()<>]+)\/[0-9a-z-]+$/i;
const isLocalMediaPath = (value: string) =>
  blobPath.test(value) ||
  (localPath.test(value) &&
    !value
      .split('?')[0]!
      .split('/')
      .some((segment) => segment === '.' || segment === '..'));
export function validWallpaperMedia(media?: WallpaperMedia): media is WallpaperMedia {
  if (!media?.light || !media.dark) return false;
  if (![media.light, media.dark].every((variant) => isLocalMediaPath(variant.poster))) return false;
  if (media.effect === 'landscape')
    return (
      validLandscapeMedia(media.landscape, isLocalMediaPath) &&
      media.light.video === undefined &&
      media.dark.video === undefined &&
      media.aquarium === undefined &&
      media.overlay === undefined
    );
  if (media.effect === 'image') {
    return (
      media.light.video === undefined &&
      media.dark.video === undefined &&
      media.overlay === undefined &&
      media.aquarium === undefined &&
      media.rainEnabled === undefined &&
      media.rainDensity === undefined
    );
  }
  if (media.effect === 'aquarium') {
    const aquarium = media.aquarium;
    if (!aquarium?.sprites || media.light.video !== undefined || media.dark.video !== undefined) return false;
    const species = aquariumSpecies.filter((species) => typeof aquarium.sprites[species] === 'string');
    const normalized = normalizeAquariumOptions(aquarium, species);
    return (
      species.length > 0 &&
      (aquarium.vectorFish === undefined || typeof aquarium.vectorFish === 'boolean') &&
      Object.entries(aquarium.sprites).every(
        ([species, path]) =>
          aquariumSpecies.includes(species as (typeof aquariumSpecies)[number]) &&
          typeof path === 'string' &&
          isLocalMediaPath(path),
      ) &&
      Array.isArray(aquarium.fishSpecies) &&
      new Set(aquarium.fishSpecies).size === normalized.fishSpecies.length &&
      aquarium.fishSpecies.length === normalized.fishSpecies.length &&
      aquarium.fishSpecies.every((species) => normalized.fishSpecies.includes(species)) &&
      aquarium.fishCount === normalized.fishCount &&
      aquarium.bubbleSize === normalized.bubbleSize &&
      aquarium.bubbleDensity === normalized.bubbleDensity
    );
  }
  if (media.effect === 'rain') {
    return (
      media.light.video === undefined &&
      media.dark.video === undefined &&
      (media.overlay === undefined || isLocalMediaPath(media.overlay)) &&
      (media.rainEnabled === undefined || typeof media.rainEnabled === 'boolean') &&
      (media.rainDensity === undefined || ['sparse', 'normal', 'dense'].includes(media.rainDensity))
    );
  }
  return (
    media.effect === undefined &&
    media.overlay === undefined &&
    !!media.light.video &&
    !!media.dark.video &&
    [media.light.video, media.dark.video].every(isLocalMediaPath)
  );
}

const themes = ['light', 'dark'] as const;
type MediaTheme = (typeof themes)[number];
const themeFadeMs = 800;
const fadeStyle = { '--ds-wallpaper-media-theme-duration': `${themeFadeMs}ms` } as CSSProperties;

const dropStyles: readonly CSSProperties[] = (() => {
  const random = lcg(731);
  return Array.from({ length: 72 }, () => {
    const duration = 3 + random() * 10;
    const start = random();
    return {
      left: `${start * 100}%`,
      animationDuration: `${duration}s`,
      animationDelay: `-${random() * duration}s`,
      '--ds-rain-drift': `${(random() - 0.5) * 36}px`,
      '--ds-rain-width': `${1.5 + random() * 3.5}px`,
      '--ds-rain-trail': `${8 + random() * 46}px`,
      '--ds-rain-opacity': 0.35 + random() * 0.55,
    } as CSSProperties;
  });
})();

const rainDropCounts = { sparse: 20, normal: 44, dense: 72 };

function RainOverlay({ density = 'normal' }: { density?: RainDensity }) {
  return (
    <div className="ds-wallpaper-rain" aria-hidden="true">
      {dropStyles.slice(0, rainDropCounts[density]).map((style, index) => (
        <i key={index} style={style} />
      ))}
    </div>
  );
}

function WallpaperVideo({ src, glass, onError }: { src: string; glass: boolean; onError: () => void }) {
  const [playing, setPlaying] = useState(false);
  return (
    <video
      src={src}
      className={glass ? 'ds-wallpaper-glass-loop' : undefined}
      data-playing={playing || undefined}
      muted
      loop
      playsInline
      autoPlay
      disablePictureInPicture
      onPlaying={() => setPlaying(true)}
      onError={onError}
    />
  );
}

export function MediaWallpaper({
  media,
  motion,
  onReady,
}: {
  media: WallpaperMedia;
  motion: boolean;
  onReady?: (source?: string) => void;
}) {
  if (media.effect === 'landscape') return <LandscapeWallpaper media={media} motion={motion} onReady={onReady} />;
  return media.effect === 'image' ? (
    <ImageWallpaper media={media} motion={motion} onReady={onReady} />
  ) : (
    <AnimatedMediaWallpaper media={media} motion={motion} onReady={onReady} />
  );
}

function AnimatedMediaWallpaper({
  media,
  motion,
  onReady,
}: {
  media: WallpaperMedia;
  motion: boolean;
  onReady?: (source?: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const { night, play, themeReady, canFade } = useSceneState(root, motion);
  const target = night ? 'dark' : 'light';
  const [postersSettled, setPostersSettled] = useState<Partial<Record<MediaTheme, string>>>({});
  const [presentation, setPresentation] = useState<{ theme: MediaTheme; fading: boolean }>();
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const activePoster = media[target].poster;
  const activePosterSettled = themeReady && postersSettled[target] === activePoster;
  const ready = useLatest(onReady);
  const notifyReady = Boolean(onReady);

  useEffect(() => {
    if (activePosterSettled && notifyReady) ready.current?.(activePoster);
  }, [activePoster, activePosterSettled, notifyReady, ready]);

  // 保留当前画面，等目标封面完成加载后才改变叠层透明度。
  if (themeReady && postersSettled[target] === media[target].poster && presentation?.theme !== target) {
    setPresentation({ theme: target, fading: !!presentation && canFade });
  } else if (presentation?.fading && !canFade) {
    setPresentation({ theme: presentation.theme, fading: false });
  }

  useEffect(() => {
    if (!presentation?.fading) return;
    const timer = window.setTimeout(() => {
      setPresentation((current) => (current === presentation ? { theme: current.theme, fading: false } : current));
    }, themeFadeMs + 50);
    return () => window.clearTimeout(timer);
  }, [presentation]);

  const shown = presentation?.theme ?? target;
  const fading = canFade && presentation?.fading;
  const sharedVideo = media.light.video === media.dark.video ? media.light.video : undefined;

  function settlePoster(theme: MediaTheme, poster: string) {
    setPostersSettled((current) => (current[theme] === poster ? current : { ...current, [theme]: poster }));
  }

  function renderVideo(src?: string, glass = false) {
    if (!src || !play || !themeReady || failed.has(src)) return null;
    return (
      <WallpaperVideo
        key={src}
        src={src}
        glass={glass}
        onError={() => setFailed((current) => new Set([...current, src]))}
      />
    );
  }

  return (
    <div
      ref={root}
      className="ds-wallpaper-media"
      aria-hidden="true"
      data-night={shown === 'dark' || undefined}
      data-fading={fading || undefined}
      style={fadeStyle}
    >
      {themes.map((theme) => (
        <div
          key={theme}
          className="ds-wallpaper-media-layer"
          data-theme-variant={theme}
          data-night-tint={(media.nightTint && theme === 'dark') || undefined}
        >
          <img
            src={media[theme].poster}
            alt=""
            draggable={false}
            onLoad={() => settlePoster(theme, media[theme].poster)}
            onError={() => settlePoster(theme, media[theme].poster)}
          />
          {!sharedVideo && (theme === shown || fading) && renderVideo(media[theme].video)}
        </div>
      ))}
      {sharedVideo && renderVideo(sharedVideo)}
      {media.rainEnabled !== false && media.overlay && renderVideo(media.overlay, true)}
      {media.effect === 'rain' && media.rainEnabled !== false && !media.overlay && play && themeReady && (
        <RainOverlay density={media.rainDensity} />
      )}
      {media.effect === 'aquarium' && (
        <Suspense fallback={null}>
          <AquariumScene
            animated={play && themeReady}
            options={media.aquarium}
            spriteSources={media.aquarium.vectorFish ? undefined : media.aquarium.sprites}
            overlayOnly
          />
        </Suspense>
      )}
    </div>
  );
}
