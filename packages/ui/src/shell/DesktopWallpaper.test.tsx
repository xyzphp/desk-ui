import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Desktop, isDynamicWallpaper, isSceneWallpaper, Wallpaper, wallpaperImage, wallpapers } from './Desktop';
import { onWallpaperBlank } from './wallpapers/pointerScope';
import type { RainDensity, WallpaperMedia } from './MediaWallpaper';
import { validWallpaperMedia } from './MediaWallpaper';

const wallpaperOf = (container: HTMLElement) => container.querySelector('.ds-wallpaper')!;
const media = {
  light: { video: '/media/day.mp4', poster: '/media/day.jpg' },
  dark: { video: '/media/night.mp4', poster: '/media/night.jpg' },
};

describe('wallpaper media routes', () => {
  it('keeps the playing video when only the poster resolution changes', () => {
    const { container, rerender } = render(<Desktop wallpaperMedia={media} wallpaperMotion />);
    const video = container.querySelector('video')!;
    fireEvent.playing(video);
    const light = { ...media.light, poster: '/media/day.jpg?wallpaperSize=2560' };
    rerender(<Desktop wallpaperMedia={{ ...media, light }} wallpaperMotion />);
    expect(container.querySelector('video')).toBe(video);
    expect(video).toHaveAttribute('data-playing');
    expect(container.querySelector('img')).toHaveAttribute('src', light.poster);
    rerender(<Desktop wallpaperMedia={{ ...media, light: { ...light, video: '/media/other.mp4' } }} wallpaperMotion />);
    expect(container.querySelector('video')).not.toBe(video);
  });

  it('uses a single moving layer for phone presets and keeps independent media scenes', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('pointer: coarse'), addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }));
    try {
      const { container, rerender } = render(<Desktop wallpaperMotion />);
      for (const wallpaper of ['sequoia', 'sonoma', 'aurora', 'dusk'] as const) {
        rerender(<Desktop wallpaper={wallpaper} wallpaperMotion />);
        expect(wallpaperOf(container)).toHaveClass('is-animated', 'is-panning', `ds-wp-${wallpaper}`);
        expect(wallpaperOf(container).childElementCount).toBe(0);
      }
      rerender(<Desktop wallpaper="dusk" />);
      expect(wallpaperOf(container)).not.toHaveClass('is-panning');
      rerender(<Desktop wallpaperMedia={media} wallpaperMotion />);
      expect(wallpaperOf(container)).not.toHaveClass('is-panning');
      expect(container.querySelector('video')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('accepts complete package-supplied landscape artwork and rejects remote or incomplete layers', () => {
    const media = { effect: 'landscape' as const, light: { poster: '/media/forest.webp' }, dark: { poster: '/media/forest.webp' },
      landscape: { kind: 'forest' as const, assets: { forest: '/media/forest.webp' } } };
    expect(validWallpaperMedia(media)).toBe(true);
    expect(validWallpaperMedia({ ...media, landscape: { ...media.landscape, assets: {} } })).toBe(false);
    expect(validWallpaperMedia({ ...media, landscape: { ...media.landscape, assets: { forest: 'https://example.com/forest.webp' } } })).toBe(false);
  });

  it('retains the displayed photo while replacements load and fail, and fades decoded replacements', () => {
    vi.useFakeTimers();
    const still = (poster: string) => ({ effect: 'image' as const, light: { poster }, dark: { poster } });
    try {
      const { container, rerender, unmount } = render(<Desktop wallpaperMedia={still('/media/first.jpg')} />);
      fireEvent.load(container.querySelector('img')!);
      rerender(<Desktop wallpaperMedia={still('/media/second.jpg')} />);
      expect(container.querySelector('img[src="/media/first.jpg"]')).not.toHaveAttribute('data-pending');
      const second = container.querySelector('img[src="/media/second.jpg"]')!;
      expect(second).toHaveAttribute('data-pending');
      fireEvent.load(second);
      expect(second).toHaveAttribute('data-entering');
      expect(container.querySelector('img[src="/media/first.jpg"]')).not.toBeNull();
      act(() => vi.advanceTimersByTime(850));
      expect(container.querySelector('img[src="/media/first.jpg"]')).toBeNull();
      rerender(<Desktop wallpaperMedia={still('/media/failed.jpg')} />);
      fireEvent.error(container.querySelector('img[src="/media/failed.jpg"]')!);
      expect(second).not.toHaveAttribute('data-pending');
      expect(container.querySelector('img[src="/media/second.jpg"]')).toBe(second);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders image-only media with readiness and rejects external posters', () => {
    const onReady = vi.fn();
    const still = { effect: 'image', light: { poster: '/media/day.jpg' }, dark: { poster: '/media/night.jpg' } } as const;
    expect(validWallpaperMedia(still)).toBe(true);
    expect(validWallpaperMedia({ ...still, light: { poster: 'https://example.com/day.jpg' } })).toBe(false);
    const { container } = render(<Desktop wallpaperMedia={still} wallpaperMotion onWallpaperReady={onReady} />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('.ds-wallpaper-rain')).toBeNull();
    fireEvent.load(container.querySelector('img')!);
    expect(onReady).toHaveBeenLastCalledWith('/media/day.jpg');
  });
  it('reports readiness for the active theme poster after load or failure', async () => {
    const onReady = vi.fn();
    const { container } = render(<div data-theme="dark"><Desktop wallpaperMedia={media} onWallpaperReady={onReady} /></div>);
    const posters = container.querySelectorAll('img');
    expect(onReady).not.toHaveBeenCalled();
    fireEvent.load(posters[0]!);
    expect(onReady).not.toHaveBeenCalled();
    fireEvent.load(posters[1]!);
    expect(onReady).toHaveBeenLastCalledWith(media.dark.poster);
    await act(async () => { (container.firstElementChild as HTMLElement).dataset.theme = 'light'; });
    expect(onReady).toHaveBeenLastCalledWith(media.light.poster);
  });

  it('settles a failed current poster and makes the preset fallback ready', () => {
    const onReady = vi.fn();
    const { container, rerender } = render(<Desktop wallpaperMedia={media} onWallpaperReady={onReady} />);
    fireEvent.error(container.querySelector('img')!);
    expect(onReady).toHaveBeenLastCalledWith(media.light.poster);
    rerender(<Desktop onWallpaperReady={onReady} />);
    expect(onReady).toHaveBeenLastCalledWith();
  });

  it('ignores stale image readiness callbacks and settles the current image on error', () => {
    type Preview = { src: string; complete: boolean; onload: null | (() => void); onerror: null | (() => void) };
    const previews: Preview[] = [];
    vi.stubGlobal('Image', class {
      src = ''; complete = false; onload = null; onerror = null;
      constructor() { previews.push(this); }
    });
    const onReady = vi.fn();
    try {
      const { rerender, unmount } = render(<Desktop wallpaperUrl="/media/day.jpg" onWallpaperReady={onReady} />);
      const stale = previews[0]!.onload!;
      rerender(<Desktop wallpaperUrl="/media/night.jpg" onWallpaperReady={onReady} />);
      stale();
      expect(onReady).not.toHaveBeenCalled();
      previews[1]!.onerror!();
      expect(onReady).toHaveBeenCalledExactlyOnceWith('/media/night.jpg');
      unmount();
      expect(previews[1]!.onerror).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders browser-created Blob posters and rain foreground media', () => {
    const poster = 'blob:http://localhost/123e4567-e89b-12d3-a456-426614174000';
    const overlay = 'blob:http://localhost/123e4567-e89b-12d3-a456-426614174001';
    const { container, rerender } = render(<Desktop wallpaperMedia={{
      effect: 'rain', light: { poster }, dark: { poster }, overlay, rainDensity: 'dense',
    }} wallpaperMotion />);
    expect(wallpaperOf(container)).toHaveClass('has-media');
    expect(container.querySelector('img')).toHaveAttribute('src', poster);
    expect(container.querySelector('.ds-wallpaper-glass-loop')).toHaveAttribute('src', overlay);
    rerender(<Desktop wallpaperMedia={{ effect: 'rain', light: { poster }, dark: { poster }, overlay }} />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('src', poster);
  });

  it('renders aquarium sprites from Blob media while preserving aquarium options', async () => {
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const poster = 'blob:http://localhost/123e4567-e89b-12d3-a456-426614174000';
    try {
      const { container } = render(<Desktop wallpaperMedia={{
        effect: 'aquarium', light: { poster }, dark: { poster },
        aquarium: { fishSpecies: ['clownfish'], fishCount: 12, bubbleSize: 80, bubbleDensity: 30,
          sprites: { clownfish: 'blob:http://localhost/123e4567-e89b-12d3-a456-426614174001' } },
      }} wallpaperMotion />);
      expect(wallpaperOf(container)).toHaveClass('has-media');
      await waitFor(() => expect(container.querySelector('.ds-aq-canvas')).not.toBeNull());
      expect(container.querySelector('.ds-aq-fish')).toBeNull();
      expect(container.querySelector('img')).toHaveAttribute('src', poster);
    } finally {
      context.mockRestore();
    }
  });

  it('renders same-origin media handlers with encoded query parameters', () => {
    const poster = '/media.files/serve?asset=scene%2Fday.jpg&v=1';
    const { container } = render(<Wallpaper media={{
      light: { poster, video: '/media/serve?asset=scene%2Fday.mp4&v=1' },
      dark: { poster, video: '/media/serve?asset=scene%2Fnight.mp4&v=1' },
    }} />);
    expect(wallpaperOf(container)).toHaveClass('has-media');
    expect(container.querySelector('img')).toHaveAttribute('src', poster);
  });

  it.each(['//example.com/media/day.jpg', '/media/../serve?asset=day.jpg', '/media/serve?asset=%2', '/media\\day.jpg'])(
    'falls back for unsafe media route %s', (poster) => {
      const { container } = render(<Wallpaper media={{ ...media, light: { ...media.light, poster } }} />);
      expect(wallpaperOf(container)).not.toHaveClass('has-media');
    },
  );
});

describe('Desktop 动态壁纸', () => {
  it('keeps the aquarium canvas across background and option changes and removes it when media is cleared', async () => {
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    try {
      const aquarium: WallpaperMedia = {
        effect: 'aquarium', light: { poster: '/media/day.jpg' }, dark: { poster: '/media/night.jpg' },
        aquarium: { fishSpecies: ['clownfish'], fishCount: 18, bubbleSize: 100, bubbleDensity: 55,
          sprites: { clownfish: '/media/fish.webp' } },
      };
      const { container, rerender } = render(<Desktop wallpaperMedia={aquarium} wallpaperMotion />);
      await waitFor(() => expect(container.querySelector('.ds-aq-canvas')).not.toBeNull());
      const canvas = container.querySelector('.ds-aq-canvas');
      rerender(<Desktop wallpaperMedia={{ ...aquarium, light: { poster: '/media/lagoon.jpg' },
        aquarium: { ...aquarium.aquarium, bubbleDensity: 0 } }} wallpaperMotion />);
      expect(container.querySelector('.ds-aq-canvas')).toBe(canvas);
      expect(container.querySelector('.ds-aq-backdrop')).toBeNull();
      rerender(<Desktop wallpaperMedia={{ ...aquarium,
        aquarium: { ...aquarium.aquarium, vectorFish: true, fishCount: 2 } }} wallpaperMotion />);
      expect(container.querySelectorAll('.ds-aq-fish [data-fish="clownfish"]')).toHaveLength(2);
      expect(container.querySelector('.ds-aq-fish')?.nextElementSibling).toBe(canvas);
      rerender(<Desktop />);
      expect(container.querySelector('.ds-aq-canvas')).toBeNull();
    } finally {
      context.mockRestore();
    }
  });
  it('plays only local media, follows theme, and releases video when motion is disabled', () => {
    const { container, rerender } = render(<div data-theme="dark"><Desktop wallpaperMedia={media} wallpaperMotion /></div>);
    expect(container.querySelector('video')).toHaveAttribute('src', '/media/night.mp4');
    rerender(<Desktop wallpaperMedia={media} />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('src', '/media/day.jpg');
    rerender(<Desktop wallpaperMedia={{ ...media, light: { ...media.light, video: '//other.example.com/x.mp4' } }} wallpaperMotion />);
    expect(container.querySelector('.ds-wallpaper-media')).toBeNull();
  });

  it('keeps the outgoing video until the new poster is ready and releases it after the fade', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(
        <div data-theme="light">
          <Desktop wallpaperMedia={media} wallpaperMotion />
        </div>,
      );
      const theme = container.firstElementChild as HTMLElement;
      const layer = container.querySelector('.ds-wallpaper-media')!;
      const day = layer.querySelector('[data-theme-variant="light"]')!;
      const night = layer.querySelector('[data-theme-variant="dark"]')!;
      fireEvent.load(day.querySelector('img')!);
      const dayVideo = day.querySelector('video')!;
      fireEvent.playing(dayVideo);

      await act(async () => {
        theme.dataset.theme = 'dark';
      });
      expect(layer).not.toHaveAttribute('data-night');
      expect(day.querySelector('video')).toBe(dayVideo);
      expect(night.querySelector('video')).toBeNull();

      fireEvent.load(night.querySelector('img')!);
      expect(layer).toHaveAttribute('data-night');
      expect(layer).toHaveAttribute('data-fading');
      const nightVideo = night.querySelector('video')!;
      expect(nightVideo).toBeInTheDocument();
      expect(nightVideo).not.toHaveAttribute('data-playing');
      fireEvent.playing(nightVideo);
      expect(nightVideo).toHaveAttribute('data-playing');

      await act(async () => {
        theme.dataset.theme = 'light';
      });
      expect(layer).not.toHaveAttribute('data-night');
      expect(layer).toHaveAttribute('data-fading');
      expect(day.querySelector('video')).toBe(dayVideo);
      expect(night.querySelector('video')).toBe(nightVideo);

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(layer).not.toHaveAttribute('data-fading');
      expect(day.querySelector('video')).toBe(dayVideo);
      expect(night.querySelector('video')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('switches loaded posters immediately with reduced motion enabled', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    try {
      const { container } = render(
        <div data-theme="light">
          <Desktop wallpaperMedia={media} wallpaperMotion />
        </div>,
      );
      const theme = container.firstElementChild as HTMLElement;
      const layer = container.querySelector('.ds-wallpaper-media')!;
      for (const poster of layer.querySelectorAll('img')) fireEvent.load(poster);
      await act(async () => {
        theme.dataset.theme = 'dark';
      });
      expect(layer).toHaveAttribute('data-night');
      expect(layer).not.toHaveAttribute('data-fading');
      expect(layer.querySelector('video')).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps one rain layer across the light and dark stills and removes it when paused', async () => {
    const rain = { effect: 'rain' as const, light: { poster: '/media/day.jpg' }, dark: { poster: '/media/day.jpg' }, nightTint: true };
    const stage = (motion: boolean) => (
      <div data-theme="light"><Desktop wallpaperMedia={rain} wallpaperMotion={motion} /></div>
    );
    const { container, rerender } = render(stage(true));
    const overlay = container.querySelector('.ds-wallpaper-rain');
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('video')).toBeNull();
    const layer = container.querySelector('.ds-wallpaper-media')!;
    const night = layer.querySelector('[data-theme-variant="dark"]')!;
    expect(night).toHaveAttribute('data-night-tint', 'true');
    for (const poster of layer.querySelectorAll('img')) fireEvent.load(poster);
    await act(async () => {
      (container.firstElementChild as HTMLElement).dataset.theme = 'dark';
    });
    expect(layer).toHaveAttribute('data-fading');
    expect(layer.querySelector('.ds-wallpaper-rain')).toBe(overlay);
    rerender(stage(false));
    expect(layer.querySelector('.ds-wallpaper-rain')).toBeNull();
    expect(night.querySelector('img')).toHaveAttribute('src', '/media/day.jpg');
  });

  it('keeps the same glass loop playing when posters change and stops it when motion is disabled', () => {
    const stage = (poster: string, wallpaperMotion = true) => (
      <Desktop
        wallpaperMedia={{ effect: 'rain', light: { poster }, dark: { poster }, overlay: '/media/glass.mp4' }}
        wallpaperMotion={wallpaperMotion}
      />
    );
    const { container, rerender } = render(stage('/media/river.jpg'));
    const loop = container.querySelector<HTMLVideoElement>('.ds-wallpaper-glass-loop')!;
    expect(loop).toHaveAttribute('src', '/media/glass.mp4');
    fireEvent.playing(loop);
    rerender(stage('/media/upload.jpg'));
    expect(container.querySelector('img')).toHaveAttribute('src', '/media/upload.jpg');
    expect(container.querySelector('.ds-wallpaper-glass-loop')).toBe(loop);
    expect(loop).toHaveAttribute('data-playing');
    expect(container.querySelector('.ds-wallpaper-rain')).toBeNull();
    rerender(stage('/media/upload.jpg', false));
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('src', '/media/upload.jpg');
  });

  it('changes the number of droplets and independently disables rain while retaining theme posters', () => {
    const stage = (rainDensity: RainDensity, rainEnabled = true) => (
      <Desktop
        wallpaperMedia={{
          effect: 'rain', light: { poster: '/media/day.jpg' }, dark: { poster: '/media/night.jpg' },
          rainDensity, rainEnabled,
        }}
        wallpaperMotion
      />
    );
    const { container, rerender } = render(stage('sparse'));
    expect(container.querySelectorAll('.ds-wallpaper-rain > i')).toHaveLength(20);
    rerender(stage('normal'));
    expect(container.querySelectorAll('.ds-wallpaper-rain > i')).toHaveLength(44);
    rerender(stage('dense'));
    expect(container.querySelectorAll('.ds-wallpaper-rain > i')).toHaveLength(72);
    rerender(stage('dense', false));
    expect(container.querySelector('.ds-wallpaper-rain')).toBeNull();
    expect(container.querySelectorAll('.ds-wallpaper-media img')).toHaveLength(2);
    rerender(stage('dense'));
    expect(container.querySelectorAll('.ds-wallpaper-rain > i')).toHaveLength(72);
  });

  it('releases the shared foreground video when the app rain switch is off', () => {
    const rain = {
      effect: 'rain' as const, light: { poster: '/media/day.jpg' }, dark: { poster: '/media/night.jpg' },
      overlay: '/media/glass.mp4',
    };
    const { container, rerender } = render(<Desktop wallpaperMedia={rain} wallpaperMotion />);
    expect(container.querySelector('video')).not.toBeNull();
    rerender(<Desktop wallpaperMedia={{ ...rain, rainEnabled: false }} wallpaperMotion />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('.ds-wallpaper-rain')).toBeNull();
    expect(container.querySelectorAll('.ds-wallpaper-media img')).toHaveLength(2);
    rerender(<Desktop wallpaperMedia={rain} wallpaperMotion />);
    expect(container.querySelector('video')).toHaveAttribute('src', '/media/glass.mp4');
  });

  it('纯矢量极光预设只在开启动态时渲染极光动态层（昼夜双层 SVG 与三层帷幕）', async () => {
    const { container, rerender } = render(<Desktop wallpaper="aurora" />);
    expect(wallpaperOf(container)).not.toHaveClass('is-animated');
    expect(container.querySelector('.ds-aurora-scene')).toBeNull();
    rerender(<Desktop wallpaper="aurora" wallpaperMotion />);
    expect(wallpaperOf(container)).toHaveClass('ds-wp-aurora', 'is-animated');
    const scene = await waitFor(() => {
      const element = container.querySelector('.ds-aurora-scene');
      expect(element).not.toBeNull();
      return element!;
    });
    expect(scene).toHaveAttribute('aria-hidden', 'true');
    expect(scene).toHaveAttribute('data-play');
    expect(scene.querySelectorAll('.ds-aurora-svg')).toHaveLength(2);
    expect(scene.querySelectorAll('.ds-aurora-svg[data-kind="day"] .ds-au-curtain')).toHaveLength(3);
    expect(container.querySelector('.ds-wallpaper-flow')).toBeNull();
  });

  it('水族馆使用昼夜底图、光柱、SVG 鱼群与一张 Canvas 气泡层，关闭动态时静止', async () => {
    const { container, rerender } = render(<Desktop wallpaper="aquarium" wallpaperMotion />);
    const scene = await waitFor(() => {
      const element = container.querySelector('.ds-aquarium');
      expect(element).not.toBeNull();
      return element!;
    });
    expect(scene).toHaveAttribute('aria-hidden', 'true');
    expect(scene).toHaveAttribute('data-play');
    expect(scene.querySelectorAll('.ds-aq-backdrop')).toHaveLength(2);
    expect(scene.querySelectorAll('.ds-aq-rays path')).toHaveLength(3);
    expect(scene.querySelectorAll('.ds-aq-fish [data-fish]')).toHaveLength(18);
    expect(scene.querySelectorAll('canvas.ds-aq-canvas')).toHaveLength(1);
    expect(container.querySelector('.ds-wallpaper-flow')).toBeNull();
    rerender(<Desktop wallpaper="aquarium" />);
    expect(wallpaperOf(container)).not.toHaveClass('is-animated');
    expect(container.querySelector('.ds-aquarium')).not.toHaveAttribute('data-play');
  });

  it('壁纸指针交互只认壁纸范围内的空白处：按钮、窗口与范围外的元素不算', () => {
    const { container } = render(
      <>
        <Desktop wallpaper="aquarium">
          <main className="ds-desktop-area">
            <button type="button">图标</button>
          </main>
        </Desktop>
        <p>外部</p>
      </>,
    );
    const layer = wallpaperOf(container);
    expect(onWallpaperBlank(layer, container.querySelector('main'))).toBe(true);
    expect(onWallpaperBlank(layer, screen.getByRole('button', { name: '图标' }))).toBe(false);
    expect(onWallpaperBlank(layer, screen.getByText('外部'))).toBe(false);
    expect(onWallpaperBlank(layer, null)).toBe(false);
  });

  it('自定义图片优先：不渲染水族馆或流动层，开启动态时图片缓慢推移', () => {
    const { container } = render(
      <Desktop wallpaper="aquarium" wallpaperUrl="/api/wallpaper/1?v=2" wallpaperMotion />,
    );
    expect(wallpaperOf(container)).toHaveClass('has-image', 'is-animated');
    expect(container.querySelector('.ds-aquarium')).toBeNull();
    expect(container.querySelector('.ds-wallpaper-flow')).toBeNull();
  });

  it('水族馆、森林、草原、星空是画作场景壁纸：按需加载场景层，不叠加渐变流动层；关闭动态时静止', async () => {
    expect(wallpapers).toEqual(['sequoia', 'sonoma', 'aurora', 'dusk', 'aquarium', 'forest', 'grassland', 'galaxy']);
    expect(wallpapers.filter(isSceneWallpaper)).toEqual(['aquarium', 'forest', 'grassland', 'galaxy']);
    expect(wallpapers.filter(isDynamicWallpaper)).toEqual(['aquarium', 'forest', 'grassland', 'galaxy']);
    for (const name of ['aquarium', 'forest', 'grassland', 'galaxy'] as const) {
      const { container, rerender, unmount } = render(<Desktop wallpaper={name} wallpaperMotion />);
      expect(wallpaperOf(container)).toHaveClass(`ds-wp-${name}`, 'is-animated');
      const scene = await waitFor(() => {
        const element = container.querySelector(`.ds-${name}`);
        expect(element).not.toBeNull();
        return element!;
      });
      expect(scene).toHaveAttribute('aria-hidden', 'true');
      expect(scene).toHaveAttribute('data-play');
      expect(scene).not.toHaveAttribute('data-night');
      expect(container.querySelector('.ds-wallpaper-flow')).toBeNull();
      rerender(<Desktop wallpaper={name} />);
      expect(container.querySelector(`.ds-${name}`)).not.toHaveAttribute('data-play');
      unmount();
    }
  });

  it('深色主题切到夜景；同一页面上的两份壁纸使用各自的 SVG 定义 id', async () => {
    document.documentElement.dataset.theme = 'dark';
    try {
      const { container } = render(
        <>
          <Wallpaper name="forest" motion />
          <Wallpaper name="forest" />
        </>,
      );
      const scenes = await waitFor(() => {
        const found = container.querySelectorAll('.ds-forest');
        expect(found).toHaveLength(2);
        return found;
      });
      for (const scene of scenes) expect(scene).toHaveAttribute('data-night');
      const ids = Array.from(container.querySelectorAll('clipPath')).map((node) => node.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(scenes[0]!.querySelectorAll('.ds-fs-star').length).toBeGreaterThan(50);
    } finally {
      delete document.documentElement.dataset.theme;
    }
  });

  it('有自定义图片时不挂载场景；Wallpaper 也可单独使用', async () => {
    const { container } = render(<Desktop wallpaper="galaxy" wallpaperUrl="/wallpaper.jpg" wallpaperMotion />);
    expect(container.querySelector('.ds-galaxy')).toBeNull();
    const standalone = render(<Wallpaper className="login-bg" name="grassland" />);
    const layer = standalone.container.querySelector('.ds-wallpaper')!;
    expect(layer).toHaveClass('login-bg', 'ds-wp-grassland');
    expect(layer).not.toHaveClass('is-animated');
    await waitFor(() => expect(layer.querySelector('.ds-grassland')).not.toHaveAttribute('data-play'));
  });

  it('支持安全的光栅 Data URL 与本地 Blob URL 作为自定义壁纸，并拒绝不安全协议', () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    expect(wallpaperImage(dataUrl)).toBe(`url("${dataUrl}")`);
    expect(wallpaperImage('blob:http://localhost:5173/123e4567-e89b-12d3-a456-426614174000')).toMatch(/^url\("blob:/);
    expect(wallpaperImage('https://example.com/a.jpg')).toBeUndefined();
    expect(wallpaperImage('data:image/svg+xml;base64,PHN2Zy8+')).toBeUndefined();
    const standalone = render(<Wallpaper className="login-bg" name="grassland" url={dataUrl} />);
    const layer = standalone.container.querySelector('.ds-wallpaper')!;
    expect(layer).toHaveClass('login-bg', 'ds-wp-grassland', 'has-image');
    expect(layer).not.toHaveClass('is-animated');
  });
});
