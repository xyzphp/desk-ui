import { useEffect, useRef, useState } from 'react';
import { useLatest } from '../foundation/useLatest';
import { useSceneState } from './wallpapers/useSceneState';
import type { WallpaperMedia } from './MediaWallpaper';

/** Retain decoded frames while a replacement loads, then dissolve between them. */
export function ImageWallpaper({
  media,
  motion,
  onReady,
}: {
  media: Extract<WallpaperMedia, { effect: 'image' }>;
  motion: boolean;
  onReady?: (source?: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const { night, themeReady, canFade } = useSceneState(root, motion);
  const source = media[night ? 'dark' : 'light'].poster;
  const [frames, setFrames] = useState<{ active?: string; previous?: string }>({});
  const [failed, setFailed] = useState<string>();
  const ready = useLatest(onReady);
  const notifyReady = !!onReady;
  useEffect(() => {
    if (source !== frames.active && source === frames.previous) {
      setFrames({ active: source, previous: canFade ? frames.active : undefined });
    }
  }, [source, frames, canFade]);
  useEffect(() => {
    if (themeReady && notifyReady && (frames.active === source || failed === source)) ready.current?.(source);
  }, [themeReady, notifyReady, frames.active, source, failed, ready]);
  useEffect(() => {
    if (!frames.previous) return;
    const timer = window.setTimeout(
      () => {
        setFrames((current) => (current === frames ? { active: current.active } : current));
      },
      canFade ? 850 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [frames, canFade]);
  const sources = [...new Set([frames.previous, frames.active, source].filter((value): value is string => !!value))];
  return (
    <div
      ref={root}
      className="ds-wallpaper-media ds-wallpaper-photo-stack"
      aria-hidden="true"
      data-night-tint={(media.nightTint && night) || undefined}
    >
      {sources.map((poster) => (
        <img
          key={poster}
          src={poster}
          alt=""
          draggable={false}
          className="ds-wallpaper-photo"
          data-pending={(poster !== frames.active && poster !== frames.previous) || undefined}
          data-entering={(canFade && !!frames.previous && poster === frames.active) || undefined}
          onLoad={() => {
            if (poster !== source) return;
            setFrames((current) =>
              current.active === poster
                ? current
                : {
                    active: poster,
                    previous: canFade ? current.active : undefined,
                  },
            );
          }}
          onError={() => {
            if (poster === source) setFailed(poster);
          }}
        />
      ))}
    </div>
  );
}
