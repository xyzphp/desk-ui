import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { useLabels } from '../foundation/ConfigProvider';
import { cx } from '../foundation/cx';
import { Icon, type IconName } from '../foundation/Icon';

/** 默认与预设的应用图标渐变：覆盖 14 组高对比渐变，保证浅色矢量符号与底板层次清晰。 */
export const appGradients = {
  slate: 'linear-gradient(160deg,#7c8ca0,#4b596b)',
  blue: 'linear-gradient(160deg,#38a1ff,#1d6ef2)',
  indigo: 'linear-gradient(160deg,#6c7cf8,#4353d8)',
  green: 'linear-gradient(160deg,#34c759,#1b9e4b)',
  orange: 'linear-gradient(160deg,#ff9f2e,#ea6a12)',
  pink: 'linear-gradient(160deg,#f96894,#d9366a)',
  purple: 'linear-gradient(160deg,#9b72f2,#6c42d9)',
  red: 'linear-gradient(160deg,#f86565,#d93545)',
  cyan: 'linear-gradient(160deg,#24b8e6,#0ea5e9)',
  teal: 'linear-gradient(160deg,#26baa8,#0d8f80)',
  amber: 'linear-gradient(160deg,#f5a623,#d97706)',
  violet: 'linear-gradient(160deg,#8b5cf6,#6d28d9)',
  brown: 'linear-gradient(160deg,#a67c5b,#784e32)',
  graphite: 'linear-gradient(160deg,#525d6d,#27303d)',
} as const;

export interface AppIconAppearance {
  /** lucide 图标名称。 */
  icon?: IconName;
  /** 文字 / 符号图标（原系统的 app.icon），优先级低于 image。 */
  glyph?: string;
  /** 图片图标地址，默认透明衬底并按容器圆角裁切。 */
  image?: string;
  /** 右下角的辅助图形，含提示名称和可选渐变色。 */
  cornerMark?: { icon: IconName; label: string; color?: keyof typeof appGradients };
  /** 渐变或纯色背景，仅用于 icon / glyph。 */
  color?: string;
  /** 透明背景的独立图标，去掉底板与圆角裁切。 */
  transparent?: boolean;
  /** 像素尺寸；缺省由容器（Dock、桌面图标）的 CSS 决定。 */
  size?: number;
  /** 图形亮度系数：0 为黑色，1 为原色，大于 1 提亮；默认 1（原色）；负数按 0 处理。 */
  brightness?: number;
  /** 阴影：default 为原站的中性阴影；tinted 取背景渐变的末端色（或 shadowColor）做同色柔和阴影。 */
  shadow?: 'default' | 'tinted';
  /** tinted 阴影的颜色，用于图片图标或背景不含十六进制色值的图标；缺省时取背景渐变末端色，图片图标无色可取则保持默认阴影。 */
  shadowColor?: string;
  /** 内部图形的像素尺寸；默认图标占底板 50%，图片占满。 */
  iconSize?: number;
  /** 内部图形相对默认尺寸（底板 50%）的缩放倍数，正数有效；iconSize 提供时优先使用 iconSize。 */
  symbolScale?: number;
  /** lucide 矢量笔画宽度（SVG 单位），默认 1.8。 */
  strokeWidth?: number;
}

interface AppIconBaseProps extends Omit<ComponentProps<'div'>, 'children' | 'onSelect' | 'color'>, AppIconAppearance {
  children?: ReactNode;
}

export interface AppIconGraphicProps extends AppIconBaseProps {
  variant?: 'graphic';
  label?: never;
  selected?: never;
  onSelect?: never;
  onOpen?: never;
  unreadCount?: never;
  attention?: never;
  unreadLabel?: never;
}

export interface AppIconDesktopProps extends AppIconBaseProps {
  variant: 'desktop';
  label: string;
  selected?: boolean;
  onSelect?: () => void;
  onOpen?: () => void;
  /** 可选未读数；只在桌面图标形态显示角标。 */
  unreadCount?: number;
  /** 收到新消息时闪烁图形，不改变图标背景。 */
  attention?: boolean;
  /** 覆盖包含未读数量的可访问名称。 */
  unreadLabel?: (count: number) => string;
}

export type AppIconProps = AppIconGraphicProps | AppIconDesktopProps;

type IconStyle = CSSProperties & {
  '--ds-app-icon-shadow-color'?: string;
  '--ds-app-icon-brightness'?: number | string;
  '--ds-app-icon-size'?: string;
  '--ds-app-icon-symbol-size'?: string;
  '--ds-app-icon-symbol-scale'?: number | string;
  '--desktop-icon-size'?: string;
};

function validBrightness(value: number | undefined) {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : undefined;
}

/** 统一应用图标：graphic 提供装饰图形，desktop 增加名称、选中与打开行为。 */
export function AppIcon({
  variant = 'graphic',
  label,
  selected,
  onSelect,
  onOpen,
  unreadCount,
  attention,
  unreadLabel,
  icon,
  glyph,
  image,
  cornerMark,
  color = appGradients.slate,
  transparent,
  size,
  brightness,
  shadow,
  shadowColor: tint,
  iconSize,
  symbolScale,
  strokeWidth,
  children,
  className,
  style,
  onClick,
  onDoubleClick,
  onKeyDown,
  ...rest
}: AppIconProps) {
  const pixels = size !== undefined && Number.isFinite(size) && size > 0 ? Math.max(24, size) : undefined;
  const symbol = validBrightness(iconSize);
  const scale = validBrightness(symbolScale);
  const light = validBrightness(brightness);
  const labels = useLabels('appIcon');
  const unread = Number.isFinite(unreadCount) ? Math.max(0, Math.floor(unreadCount ?? 0)) : 0;
  const accessibleLabel =
    variant === 'desktop' && label && unread > 0
      ? unreadLabel?.(unread) ?? labels.unread(label, unread)
      : label;
  const iconStyle: IconStyle = {
    ...style,
    ...(pixels !== undefined
      ? {
          '--ds-app-icon-size': pixels + 'px',
          ...(variant === 'desktop' ? { '--desktop-icon-size': pixels + 'px' } : { width: pixels, height: pixels }),
        }
      : null),
    ...(symbol !== undefined ? { '--ds-app-icon-symbol-size': symbol + 'px' } : null),
    ...(scale !== undefined ? { '--ds-app-icon-symbol-scale': scale } : null),
    ...(light !== undefined ? { '--ds-app-icon-brightness': light } : null),
  };
  const shadowColor =
    shadow === 'tinted' ? (tint ?? (image ? undefined : color.match(/#[\da-f]{3,8}\b/gi)?.at(-1))) : undefined;
  const artworkClass = cx(
    'ds-app-icon',
    cornerMark && 'ds-app-icon--marked',
    shadowColor && 'ds-app-icon--tinted',
    image && 'ds-app-icon--image',
    image && transparent && 'ds-app-icon--transparent',
  );
  const artworkStyle: IconStyle = {
    background: image ? (transparent ? 'transparent' : 'var(--ds-icon-image-bg)') : color,
    ...(shadowColor ? { '--ds-app-icon-shadow-color': shadowColor } : null),
  };
  const content = image ? (
    <img src={image} alt="" draggable={false} />
  ) : icon ? (
    <Icon name={icon} strokeWidth={validBrightness(strokeWidth)} />
  ) : (
    (glyph ?? '▢')
  );
  const mark = cornerMark && (
    <span className="ds-app-icon-mark" title={cornerMark.label} style={{ background: appGradients[cornerMark.color ?? 'slate'] }}>
      <Icon name={cornerMark.icon} strokeWidth={2.4} />
    </span>
  );
  if (variant === 'graphic') {
    return (
      <div
        aria-hidden="true"
        {...rest}
        className={cx(artworkClass, 'ds-app-icon--graphic', className)}
        style={{ ...artworkStyle, ...iconStyle }}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
      >
        {children ?? content}
        {mark}
      </div>
    );
  }
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={accessibleLabel}
      aria-pressed={selected ?? false}
      title={label}
      {...rest}
      className={cx(
        'ds-desktop-icon',
        selected && 'is-selected',
        unread > 0 && 'has-app-unread',
        unread > 0 && attention && 'app-attention-flash',
        className,
      )}
      style={iconStyle}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onSelect?.();
      }}
      onDoubleClick={(event) => {
        onDoubleClick?.(event);
        if (!event.defaultPrevented) onOpen?.();
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.repeat) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen?.();
        }
      }}
    >
      <div className="ds-desktop-icon-art" aria-hidden="true">
        {children ?? (
          <div className={artworkClass} style={artworkStyle} aria-hidden="true">
            {content}
          </div>
        )}
        {mark}
        {unread > 0 && (
          <b className="ds-app-icon-unread" aria-hidden="true">
            {unread > 99 ? '99+' : unread}
          </b>
        )}
      </div>
      <span>{label}</span>
    </div>
  );
}
