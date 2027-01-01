import { createContext, useContext, useEffect, useImperativeHandle, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import { useGlassInk } from './useGlassInk';
import { supportsGlassRefraction } from './glassSupport';
import { useGlassGlint } from './useGlassGlint';
import { usePhoneDesktop } from './usePhoneDesktop';
import { cx } from '../foundation/cx';
import { useLatest } from '../foundation/useLatest';
import { useElementDark } from '../foundation/useElementDark';
import { MediaWallpaper, validWallpaperMedia, type RainDensity, type WallpaperMedia } from './MediaWallpaper';
import { WallpaperFlow } from './WallpaperScene';
import { sceneWallpaperNames, type SceneWallpaperName } from './wallpapers/names';
import { SceneWallpaper } from './wallpapers/SceneWallpaper';

export type DockStyle = 'macos' | 'windows';
export type WindowPlatform = 'macos' | 'windows';
export type DesktopCardStyle = 'frosted' | 'liquid' | 'clear' | 'refractive';
export type LiquidGlassEffect = 'classic' | 'water';
/** Legacy clear and refractive preferences resolve to liquid. */
export type DesktopGlassMaterial = Exclude<DesktopCardStyle, 'refractive'>;
export function resolveDesktopCardStyle(preferred: DesktopCardStyle, _dark: boolean): 'frosted' | 'liquid' {
  return preferred === 'liquid' || preferred === 'clear' || preferred === 'refractive' ? 'liquid' : 'frosted';
}

/** Light liquid glass uses the light palette. Extensions receive the compatible base material. */
export function desktopGlassMaterial(preferred: DesktopCardStyle, dark: boolean): DesktopGlassMaterial {
  const style = resolveDesktopCardStyle(preferred, dark);
  return dark ? style : 'frosted';
}

/** Theme-aware wallpaper tint for desktop roots and mirrored surfaces. Opacity is a percentage. */
export function wallpaperScrim(opacity: number, dark: boolean): string {
  const percent = Number.isFinite(opacity) ? Math.min(100, Math.max(0, opacity)) : 10;
  return dark ? 'transparent' : `color-mix(in srgb, var(--ds-wallpaper-scrim-color) ${percent}%, transparent)`;
}
export type { SceneWallpaperName, WallpaperMedia, RainDensity };
export type WallpaperName = 'sequoia' | 'sonoma' | 'aurora' | 'dusk' | SceneWallpaperName;
export interface WallpaperPoster {
  light: string;
  dark?: string;
  nightTint?: boolean;
}

/**
 * 内置壁纸名称；显示名称来自 ConfigProvider 的 wallpaperPicker 文案。
 * 前四个是内置抽象层次渐变预设（配同色系托底渐变与柔和动态光层）；aquarium / forest / grassland / galaxy 是按需加载的手绘画作动态场景。
 */
export const wallpapers: readonly WallpaperName[] = ['sequoia', 'sonoma', 'aurora', 'dusk', ...sceneWallpaperNames];

/** 手绘画作 + SVG / Canvas 动画的场景壁纸（水族馆、森林、草原、星空），昼夜跟随深色主题。 */
export const isSceneWallpaper = (name: WallpaperName): name is SceneWallpaperName =>
  (sceneWallpaperNames as readonly string[]).includes(name);

/** 自带场景的动态壁纸（即画作场景）：选中时宿主通常一并开启动态效果。 */
export const isDynamicWallpaper = (name: WallpaperName) => isSceneWallpaper(name);

/** 宿主给出的壁纸图片仅允许同源根路径，或本地安全光栅图片 Data URL / Blob URL。 */
export function wallpaperImage(url?: string) {
  if (!url) return undefined;
  if (/^\/(?![\/\\])[^\u0000-\u0020"'\\]*$/.test(url)) return `url("${url}")`;
  if (/^data:image\/(?:png|jpeg|gif|webp|avif|bmp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(url)) return `url("${url}")`;
  if (/^blob:(?:null|https?:\/\/[^\u0000-\u0020"'\\()<>]+)\/[0-9a-z-]+$/i.test(url)) return `url("${url}")`;
  return undefined;
}

export function wallpaperPosterStyle({ light, dark, nightTint }: WallpaperPoster): CSSProperties {
  return {
    '--ds-wallpaper-option-light': wallpaperImage(light),
    '--ds-wallpaper-option-dark': wallpaperImage(dark ?? (nightTint ? light : undefined)),
    '--ds-wallpaper-option-dark-filter': nightTint ? 'var(--ds-wallpaper-night-tint)' : undefined,
  } as CSSProperties;
}

interface DesktopContextValue {
  phone?: boolean;
  windowPlatform: WindowPlatform;
  dockStyle: DockStyle;
  /** 生效的玻璃材质，旧版通透和折射均映射为液态玻璃。 */
  cardStyle: DesktopCardStyle;
  glassFlow: boolean;
  /** 表面实际使用的 CSS 玻璃，见 desktopGlassMaterial。 */
  glassMaterial: DesktopGlassMaterial;
  /** 小组件与卡片的边缘弯折背景；浏览器不支持或动态壁纸播放时为 false，改用 CSS 侧壁明暗。 */
  glassLens?: boolean;
  dark?: boolean;
}

const DesktopContext = createContext<DesktopContextValue>({
  windowPlatform: 'macos',
  dockStyle: 'macos',
  cardStyle: 'frosted',
  glassFlow: false,
  glassMaterial: 'frosted',
});

/** 读取最近的 Desktop 配置（窗口标题栏平台、Dock 样式、桌面卡片样式）。 */
export function useDesktop(): DesktopContextValue {
  return useContext(DesktopContext);
}

export interface DesktopProps extends ComponentProps<'div'> {
  'data-phone'?: boolean;
  /** Dock / 菜单栏样式：macOS 悬浮 Dock，Windows 底部任务栏。 */
  dockStyle?: DockStyle;
  /** 窗口标题栏样式；缺省跟随 dockStyle。 */
  windowPlatform?: WindowPlatform;
  /** Windows 任务栏里应用按钮（含开始按钮）的位置：居中（默认）或靠左；仅 dockStyle="windows" 生效。 */
  dockAlign?: 'center' | 'left';
  /** Both themes support frosted and liquid glass. */
  cardStyle?: DesktopCardStyle;
  /** Classic keeps edge highlights and refraction. Water adds hover currents, wakes and tap ripples. */
  liquidEffect?: LiquidGlassEffect;
  wallpaper?: WallpaperName;
  /** Enhanced wallpaper contrast combines a light-theme tint with frosted panels for white text. */
  wallpaperContrast?: 'standard' | 'enhanced';
  /** Light-theme tint percentage (0–100), or auto for adaptive contrast. Omit to use theme tokens. */
  wallpaperDim?: number | 'auto';
  /** Resolved automatic percentage for mirrored wallpaper surfaces. */
  onWallpaperDimChange?: (percent: number) => void;
  /** Liquid glass clarity, 0–100. Higher values reveal more wallpaper. */
  glassTransparency?: number;
  /** 同源图片路径，或本地安全光栅图片 Data URL / Blob URL，预设壁纸作为回退。 */
  wallpaperUrl?: string;
  /** Theme-aware same-origin or Blob media with a desktop-rendered effect. */
  wallpaperMedia?: WallpaperMedia;
  /** 当前主题封面完成加载或失败时回调。渐变与内置场景传 undefined。 */
  onWallpaperReady?: (source?: string) => void;
  /**
   * 动态壁纸：手机上的内置预设和自定义图片缓慢推移，电脑上的预设使用矢量动画。水族馆、森林、草原、星空是手绘画作上的动画层
   * （摆尾的鱼群与气泡、雾、水波、草浪、牛羊、星星与流星）。水族馆的鱼躲开指针，点击桌面空白处惊散鱼群、冒出气泡；
   * 森林随指针视差、散出光点，划过湖面泛起涟漪。
   * 关闭时场景壁纸仍显示完整画面但静止；系统要求减弱动态效果时一律静止。
   */
  wallpaperMotion?: boolean;
}

/**
 * 桌面根容器：壁纸、壳层样式变量和窗口平台。对应原系统的 body + #wallpaper。
 * 内部的 MenuBar、Dock、弹层使用 position: fixed，会相对本容器定位，所以可铺满页面，也可放进示例舞台。
 */
export function Desktop({
  dockStyle = 'macos',
  windowPlatform,
  dockAlign,
  cardStyle = 'frosted',
  liquidEffect = 'water',
  wallpaper = 'sequoia',
  wallpaperContrast = 'standard',
  wallpaperDim,
  onWallpaperDimChange,
  glassTransparency = 80,
  wallpaperUrl,
  wallpaperMedia,
  wallpaperMotion,
  onWallpaperReady,
  className,
  style,
  children,
  ref,
  ...rest
}: DesktopProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);
  const dark = useElementDark(root) === true;
  const effective = resolveDesktopCardStyle(cardStyle, dark);
  const material = desktopGlassMaterial(cardStyle, dark);
  const platform = windowPlatform ?? dockStyle;
  const clarity = effective === 'liquid'
    ? Math.round(Math.min(100, Math.max(0, Number.isFinite(glassTransparency) ? glassTransparency : 80)))
    : undefined;
  // Anchor each surface at slider 80 while preserving both ends of the slider.
  const tint = (at80: number, minimum = 0) => {
    const value = clarity ?? 80;
    const opacity = value <= 80 ? 100 - (value * at80) / 80 : minimum + ((100 - value) * (100 - at80 - minimum)) / 20;
    return `${opacity}%`;
  };
  const [autoDim, setAutoDim] = useState(0);
  const dim = wallpaperDim === 'auto' ? (dark ? 0 : autoDim) : wallpaperDim;
  const reportDim = useLatest(onWallpaperDimChange);
  useEffect(() => {
    if (wallpaperDim === 'auto') reportDim.current?.(dim ?? 0);
  }, [dim, wallpaperDim, reportDim]);
  useGlassInk(root, clarity !== undefined, wallpaperImage(wallpaperUrl) ? wallpaperUrl : undefined,
    wallpaperDim === 'auto' ? setAutoDim : undefined, dark);
  const glassFlow = effective === 'liquid' && liquidEffect === 'water';
  useGlassGlint(root, effective === 'liquid', glassFlow);
  const [refracts] = useState(supportsGlassRefraction);
  // A moving wallpaper would rerun the filter of every widget on every frame.
  const glassLens = effective === 'liquid' && refracts && !wallpaperMotion;
  return (
    <DesktopContext.Provider
      value={{
        phone: rest['data-phone'], windowPlatform: platform, dockStyle, cardStyle: effective,
        glassMaterial: material, glassLens, glassFlow, dark,
      }}
    >
      <div
        ref={root}
        className={cx('ds-desktop', 'ds-scrollable', className)}
        data-dock-style={dockStyle}
        data-window-platform={platform}
        data-dock-align={dockStyle === 'windows' && dockAlign === 'left' ? 'left' : undefined}
        data-card-style={material}
        data-glass-clarity={clarity}
        data-liquid-glass={effective === 'liquid' || undefined}
        data-glass-flat={(effective === 'liquid' && !glassLens) || undefined}
        data-wallpaper-contrast={wallpaperContrast === 'enhanced' ? 'enhanced' : undefined}
        data-auto-dim={wallpaperDim === 'auto' || undefined}
        style={wallpaperDim === undefined && clarity === undefined ? style : {
          ...style,
          ...(dim === undefined ? {} : { '--ds-wallpaper-scrim': wallpaperScrim(dim, dark) }),
          ...(clarity === undefined ? {} : {
            '--ds-bar-tint': tint(90),
            '--ds-system-bar-tint': tint(65),
            '--ds-island-tint': tint(88),
            '--ds-dock-tint': tint(85),
            '--ds-widget-tint': tint(70),
            '--ds-form-tint': tint(75),
            '--ds-start-tint': tint(70),
            '--ds-notice-tint': tint(60, 38),
            '--ds-menu-tint': tint(45, 40),
          }),
        } as CSSProperties}
        {...rest}
      >
        <Wallpaper name={wallpaper} url={wallpaperUrl} media={wallpaperMedia} motion={wallpaperMotion} onReady={onWallpaperReady} />
        {children}
      </div>
    </DesktopContext.Provider>
  );
}

export interface WallpaperProps extends Omit<ComponentProps<'div'>, 'children'> {
  name?: WallpaperName;
  /** 同源图片路径，或本地安全光栅图片 Data URL / Blob URL；有图片时显示图片，预设壁纸作为回退。 */
  url?: string;
  media?: WallpaperMedia;
  /** 同 Desktop 的 wallpaperMotion。 */
  motion?: boolean;
  onReady?: (source?: string) => void;
}

/**
 * 壁纸层：内置默认底图、画作场景或宿主图片。Desktop 内部使用，也可单独铺在登录页等全屏背景里；
 * 指针交互只在 .ds-desktop 或带 data-wallpaper-scope 的祖先范围内生效。
 */
export function Wallpaper({ name = 'sequoia', url, media, motion, onReady, className, style, ...rest }: WallpaperProps) {
  const image = wallpaperImage(url);
  const source = !image && validWallpaperMedia(media) ? media : undefined;
  const phone = usePhoneDesktop();
  const animatedPreset = motion && !source && !image && !isDynamicWallpaper(name);
  const ready = useLatest(onReady);
  const notifyReady = Boolean(onReady);
  useEffect(() => {
    if (!notifyReady || source) return;
    if (!image) {
      ready.current?.();
      return;
    }
    let settled = false;
    const poster = new Image();
    const settle = () => {
      if (settled) return;
      settled = true;
      ready.current?.(url);
    };
    poster.onload = settle;
    poster.onerror = settle;
    poster.src = url!;
    if (poster.complete) settle();
    return () => {
      settled = true;
      poster.onload = null;
      poster.onerror = null;
    };
  }, [image, notifyReady, ready, source, url]);
  // Poster resolution upgrades must not restart a playing video.
  const mediaKey = source && (
    source.effect === 'image' ? 'image'
      : source.effect === 'landscape' ? `landscape|${source.landscape.kind}`
      : source.effect === 'aquarium' ? `aquarium|${Object.values(source.aquarium.sprites).join('|')}`
        : JSON.stringify([source.effect, source.overlay, source.light.video, source.dark.video])
  );
  return (
    <div
      className={cx('ds-wallpaper', `ds-wp-${name}`, motion && !source && 'is-animated',
        animatedPreset && phone && 'is-panning', image && 'has-image', source && 'has-media', className)}
      style={image ? { ...style, backgroundImage: image } : style}
      {...rest}
    >
      {source && <MediaWallpaper key={mediaKey} media={source} motion={!!motion} onReady={onReady} />}
      {!source && !image && isSceneWallpaper(name) && <SceneWallpaper name={name} animated={!!motion} />}
      {animatedPreset && !phone && <WallpaperFlow name={name} />}
    </div>
  );
}

/** 菜单栏下方的工作区域，放桌面图标与窗口。 */
export function DesktopArea({ className, ...rest }: ComponentProps<'main'>) {
  return <main className={cx('ds-desktop-area', className)} {...rest} />;
}

/** 桌面图标容器：纵向排列、满列换行（原系统由脚本记录每个图标的网格位置）。 */
export function DesktopIcons({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('ds-desktop-icons', 'ds-scrollable', className)} {...rest} />;
}
