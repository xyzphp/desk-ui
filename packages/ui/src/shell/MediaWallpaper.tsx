import { useRef, useState } from 'react';
import { useSceneState } from './wallpapers/useSceneState';

interface MediaVariant {
  video: string;
  poster: string;
}

export interface WallpaperMedia {
  light: MediaVariant;
  dark: MediaVariant;
}

// Host media must use a same-origin path. Keep the fallback wallpaper for incomplete or external sources.
const localPath = /^\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)+(?:\?[\w=&.-]+)?$/;
export function validWallpaperMedia(media?: WallpaperMedia): media is WallpaperMedia {
  return (
    !!media &&
    [media.light, media.dark].every(
      (variant) => variant && localPath.test(variant.poster) && localPath.test(variant.video),
    )
  );
}

export function MediaWallpaper({ media, motion }: { media: WallpaperMedia; motion: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { night, play } = useSceneState(root, motion);
  const { poster, video } = night ? media.dark : media.light;
  const [failed, setFailed] = useState('');
  return (
    <div ref={root} className="ds-wallpaper-media" aria-hidden="true">
      <img src={poster} alt="" draggable={false} />
      {play && failed !== video && (
        <video
          key={video}
          src={video}
          poster={poster}
          muted
          loop
          playsInline
          autoPlay
          disablePictureInPicture
          onError={() => setFailed(video)}
        />
      )}
    </div>
  );
}
