import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { PageTabs, type PageTabsProps } from './AdminShell';
import { cx } from '../foundation/cx';
import { useLabels } from '../foundation/ConfigProvider';
import { Icon, type IconName } from '../foundation/Icon';
import { IconButton } from '../primitives/Button';
import { Badge } from '../primitives/Display';
import { Tooltip } from '../primitives/Tooltip';
import { useDesktop, type WindowPlatform } from './Desktop';
import { MenuItem } from './Overlay';
import { AnchorPopover } from '../foundation/AnchorPopover';
import { startDockMotion } from './dockMotion';

export type WindowAction = 'close' | 'minimize' | 'maximize';

export interface WindowUpdateActionProps {
  label: string;
  hint?: string;
  state?: 'idle' | 'available' | 'busy';
  menu?: boolean;
  onClick: () => void;
}

/** 标题栏和页签栏共用同一个受控操作。窄屏可切换为显示完整操作文案的菜单项。 */
export function WindowUpdateAction({ label, hint = label, state = 'idle', menu, onClick }: WindowUpdateActionProps) {
  const icon = 'circle-fading-arrow-up';
  const busy = state === 'busy';
  const badge = { className: 'ds-window-update', dot: true, tone: 'accent', visible: state === 'available', label } as const;
  if (menu) {
    return (
      <MenuItem disabled={busy} aria-busy={busy} onClick={onClick}>
        <Badge {...badge} aria-hidden="true">
          <Icon name={icon} />
        </Badge>
        {hint}
      </MenuItem>
    );
  }
  return (
    <Badge {...badge}>
      <Tooltip text={hint} placement="bottom" disabled={busy}>
        {(trigger) => (
          <IconButton
            {...trigger}
            variant="quiet"
            icon={icon}
            label={label}
            title={busy ? label : undefined}
            loading={busy}
            onClick={(event) => {
              trigger.onClick?.(event);
              onClick();
            }}
          />
        )}
      </Tooltip>
    </Badge>
  );
}

const WindowTabsHost = createContext<HTMLDivElement | null>(null);

/** 将受控页签放入最近的窗口标题栏。嵌入视图没有标题栏，导航状态由调用方保留。 */
export function WindowPageTabs(props: PageTabsProps) {
  const host = useContext(WindowTabsHost);
  if (!host || !props.items.length) return null;
  return createPortal(<PageTabs {...props} />, host);
}

export const windowTiles = [
  'left',
  'right',
  'top',
  'bottom',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
] as const;
export type WindowTile = (typeof windowTiles)[number];

/** 窗口原位展开 / 最小化收起的视口坐标系锚点（中心点与可选尺寸）。 */
export interface WindowMotionOrigin {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface WindowControlsProps {
  platform?: WindowPlatform;
  maximized?: boolean;
  /** 可见标题栏按钮，省略时显示全部平台控件。 */
  controls?: readonly WindowAction[];
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  tile?: WindowTile;
  /** Enables the layout picker. An undefined side restores the floating window. */
  onTileChange?: (side?: WindowTile) => void;
  /** Optional layout action. The host owns the fullscreen space and its exit control. */
  onEnterFullscreen?: () => void;
}

/** 标题栏控件。macOS：左侧红黄绿圆点，悬停显示图标；Windows：右侧矩形按钮，关闭悬停变红。 */
export function WindowControls({
  platform,
  maximized = false,
  controls,
  onClose,
  onMinimize,
  onToggleMaximize,
  tile,
  onTileChange,
  onEnterFullscreen,
}: WindowControlsProps) {
  const labels = useLabels('window');
  const desktop = useDesktop();
  const current = platform ?? desktop.windowPlatform;
  const order: WindowAction[] =
    current === 'windows' ? ['minimize', 'maximize', 'close'] : ['close', 'minimize', 'maximize'];
  const visible = controls ? order.filter((action) => controls.includes(action)) : order;
  const handlers: Record<WindowAction, (() => void) | undefined> = {
    close: onClose,
    minimize: onMinimize,
    maximize: onToggleMaximize,
  };
  const icons: Record<WindowAction, IconName> = {
    close: 'x',
    minimize: 'minus',
    maximize: maximized ? 'copy' : 'square',
  };
  const layoutId = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const [picker, setPicker] = useState(false);
  const canTile = !!onTileChange && visible.includes('maximize');
  const closePicker = () => setPicker(false);
  useEffect(() => {
    if (!canTile) setPicker(false);
  }, [canTile]);
  return (
    <div
      className="ds-window-controls window-controls traffic"
      data-platform={current}
      role="group"
      aria-label={labels.controls}
    >
      {visible.map((action) => {
        const layoutTrigger = action === 'maximize' && canTile;
        const label = layoutTrigger ? labels.layout : labels[action === 'maximize' && maximized ? 'restore' : action];
        return (
          <button
            key={action}
            type="button"
            className={`is-${action} t-${action === 'minimize' ? 'min' : action === 'maximize' ? 'max' : 'close'}`}
            data-window-action={action}
            ref={layoutTrigger ? anchor : undefined}
            title={label}
            aria-label={label}
            aria-keyshortcuts={layoutTrigger ? 'ArrowDown' : undefined}
            aria-haspopup={layoutTrigger ? 'dialog' : undefined}
            aria-expanded={layoutTrigger ? picker : undefined}
            aria-controls={layoutTrigger && picker ? layoutId : undefined}
            aria-pressed={action === 'maximize' ? maximized : undefined}
            onKeyDown={(event) => {
              if (layoutTrigger && event.key === 'ArrowDown') {
                event.preventDefault();
                setPicker(true);
              }
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (!layoutTrigger) {
                closePicker();
                handlers[action]?.();
              } else {
                setPicker((open) => !open);
              }
            }}
            onDoubleClick={(event) => {
              if (!layoutTrigger || !onEnterFullscreen || event.button !== 0) return;
              event.stopPropagation();
              closePicker();
              onEnterFullscreen();
            }}
          >
            {current === 'macos' ? (
              <span className="ds-traffic-mark" aria-hidden="true" />
            ) : (
              <Icon className="xyz-icon" name={icons[action]} />
            )}
          </button>
        );
      })}
      {canTile && (
        <AnchorPopover
          id={layoutId}
          anchor={anchor}
          placement={current === 'windows' ? 'bottom-end' : 'bottom-start'}
          open={picker}
          role="dialog"
          aria-label={labels.layout}
          className="ds-window-layout"
          onClose={closePicker}
        >
          {windowTiles.map((side) => (
            <button
              key={side}
              type="button"
              aria-pressed={!maximized && tile === side}
              data-picker-focus={!maximized && tile === side}
              onClick={() => {
                closePicker();
                onTileChange(side);
              }}
            >
              <span className="ds-window-layout-preview" data-side={side} aria-hidden="true" />
              {labels[side]}
            </button>
          ))}
          <div className="ds-window-layout-actions">
            {onEnterFullscreen && (
              <button
                type="button"
                onClick={() => {
                  closePicker();
                  onEnterFullscreen();
                }}
              >
                {labels.enterFullscreen}
              </button>
            )}
            {onToggleMaximize && !maximized && (
              <button
                type="button"
                onClick={() => {
                  closePicker();
                  onToggleMaximize();
                }}
              >
                {labels.maximize}
              </button>
            )}
            {(tile || maximized) && (
              <button
                type="button"
                onClick={() => {
                  closePicker();
                  onTileChange();
                }}
              >
                {labels.restore}
              </button>
            )}
          </div>
        </AnchorPopover>
      )}
    </div>
  );
}

export interface WindowTitlebarProps
  extends Omit<ComponentProps<'div'>, 'title' | 'children' | 'onClose'>, WindowControlsProps {
  title: string;
  /** 应用图标；Windows 平台显示在标题前，macOS 平台不渲染。 */
  icon?: ReactNode;
  /** 保留原生模板需要的根标签，标题栏子结构保持不变。 */
  as?: 'div' | 'header';
  actions?: ReactNode;
  /** 标题与操作区之间的页签插槽。 */
  tabs?: ReactNode;
  /** 标题文字的 id，供对话框 aria-labelledby 引用；只指向标题，不把窗口控件并入名称。 */
  titleId?: string;
}

/** 完整标题栏：macOS 左侧控件与居中标题，Windows 右侧控件与左对齐标题。 */
export function WindowTitlebar({
  title,
  icon,
  as = 'div',
  platform,
  maximized,
  controls,
  onClose,
  onMinimize,
  onToggleMaximize,
  tile,
  onTileChange,
  onEnterFullscreen,
  actions,
  tabs,
  titleId,
  className,
  ...rest
}: WindowTitlebarProps) {
  const desktop = useDesktop();
  const current = platform ?? desktop.windowPlatform;
  const content = (
    <>
      <WindowControls
        platform={current}
        maximized={maximized}
        controls={controls}
        onClose={onClose}
        onMinimize={onMinimize}
        onToggleMaximize={onToggleMaximize}
        tile={tile}
        onTileChange={onTileChange}
        onEnterFullscreen={onEnterFullscreen}
      />
      {icon && current === 'windows' && (
        <span className="ds-window-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="ds-window-title" id={titleId}>
        {title}
      </div>
      {tabs}
      {actions && <div className="ds-window-titlebar-actions">{actions}</div>}
    </>
  );
  const titlebarClass = cx('ds-window-titlebar', !!actions && 'has-actions', className);
  return as === 'header' ? (
    <header {...rest} className={titlebarClass} data-platform={current}>
      {content}
    </header>
  ) : (
    <div {...rest} className={titlebarClass} data-platform={current}>
      {content}
    </div>
  );
}

export interface WindowGeometry {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowProps {
  /** A surrounding native dialog owns the accessible role in WindowDialog. */
  role?: 'dialog' | 'presentation';
  title: string;
  geometry: WindowGeometry;
  /** 拖动标题栏或边缘缩放时回调新的几何信息，位置状态由调用方保存。 */
  onGeometryChange?: (next: WindowGeometry) => void;
  zIndex?: number;
  /** 是否为当前焦点窗口；非焦点窗口标题变灰、阴影变浅。 */
  active?: boolean;
  maximized?: boolean;
  tile?: WindowTile;
  onTileChange?: WindowControlsProps['onTileChange'];
  onEnterFullscreen?: WindowControlsProps['onEnterFullscreen'];
  minimized?: boolean;
  minWidth?: number;
  minHeight?: number;
  onFocus?: () => void;
  onClose?: () => void;
  onMinimize?: () => void;
  onToggleMaximize?: () => void;
  /** Optional header actions, placed opposite macOS controls and beside Windows controls. */
  titlebarActions?: ReactNode;
  /** Optional visible titlebar controls; omitted means all platform controls. */
  titlebarControls?: readonly WindowAction[];
  /** 应用图标；随标题栏平台显示（当前仅 Windows 标题栏）。 */
  icon?: ReactNode;
  className?: string;
  /** 内容自己管理滚动时设为 false，避免窗口体与内部容器同时出现滚动条。 */
  scrollable?: boolean;
  /**
   * 嵌入模式：不显示标题栏和缩放手柄，忽略几何 / 最大化 / 最小化，铺满定位容器
   *（边距由 --ds-window-embedded-inset 控制）。与普通模式切换时内容不会重新挂载。
   */
  embedded?: boolean;
  /** 窗口打开时的视口锚点（如被点击的桌面图标或 Dock 图标），用于原位 FLIP 展开。 */
  origin?: WindowMotionOrigin;
  /** 窗口最小化与恢复时的视口锚点。传入函数时在每次切换时读取当前 Dock 图标位置。 */
  minimizeTarget?: WindowMotionOrigin | (() => WindowMotionOrigin | undefined);
  /** 默认尊重系统动态偏好。仅在用户主动选择播放时使用 always，强制颜色模式仍禁用动效。 */
  motion?: 'system' | 'always';
  children: ReactNode;
}

function skipWindowMotion(view: globalThis.Window | null, motion: WindowProps['motion']) {
  const media = motion === 'always' ? '(forced-colors: active)' : '(prefers-reduced-motion: reduce), (forced-colors: active)';
  return view?.matchMedia?.(media).matches === true;
}

type Gesture = 'move' | 'e' | 's' | 'w' | 'se';

const FLIP_OPEN_MS = 280;
const EMBEDDED_FLIP_MS = 280;

interface WindowBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

function readWindowBox(el: HTMLElement): WindowBox | null {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function computeOriginDelta(el: HTMLElement, anchor: WindowMotionOrigin) {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const winCenterX = rect.left + rect.width / 2;
  const winCenterY = rect.top + rect.height / 2;
  const dx = anchor.x - winCenterX;
  const dy = anchor.y - winCenterY;
  const sx = Math.max(0.14, Math.min(0.55, (anchor.width ?? 56) / rect.width));
  const sy = Math.max(0.14, Math.min(0.55, (anchor.height ?? 56) / rect.height));
  return { dx, dy, sx, sy };
}

/** 桌面窗口：标题栏（拖动 / 双击最大化）、内容区、三向缩放。必须放在 DesktopArea 内；embedded 时作为铺满容器的页面区域。 */
export function Window({
  title,
  geometry,
  onGeometryChange,
  zIndex,
  active = true,
  maximized = false,
  tile,
  onTileChange,
  onEnterFullscreen,
  minimized = false,
  role = 'dialog',
  minWidth = 360,
  minHeight = 240,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  titlebarActions,
  titlebarControls,
  icon,
  className,
  scrollable = true,
  embedded = false,
  origin,
  minimizeTarget,
  motion = 'system',
  children,
}: WindowProps) {
  const { windowPlatform } = useDesktop();
  const dockMotion = !!minimizeTarget;
  const labels = useLabels('window');
  const [dragging, setDragging] = useState(false);
  const [tabsHost, setTabsHost] = useState<HTMLDivElement | null>(null);
  const [wasEmbedded, setWasEmbedded] = useState(embedded);
  const [suppressOpenAnim, setSuppressOpenAnim] = useState(embedded);
  if ((embedded || (dockMotion && minimized)) && !suppressOpenAnim) {
    setSuppressOpenAnim(true);
  }
  const windowRef = useRef<HTMLElement>(null);
  const mountedRef = useRef(false);
  const prevMinimizedRef = useRef(minimized);
  const lastBoxRef = useRef<WindowBox | null>(null);
  const flipAnimRef = useRef<Animation | null>(null);
  const dockAnimRef = useRef<ReturnType<typeof startDockMotion>>(null);
  const gesture = useRef<{ mode: Gesture; startX: number; startY: number; origin: WindowGeometry } | null>(null);

  // 首次打开从启动位置展开。最小化与还原跟随 Dock 样式和当前图标位置。
  useLayoutEffect(() => {
    const el = windowRef.current;
    if (!dockMotion || embedded) dockAnimRef.current?.cancel();
    if (!el || embedded) {
      mountedRef.current = true;
      prevMinimizedRef.current = minimized;
      return;
    }
    const isInitialMount = !mountedRef.current;
    const wasMinimized = prevMinimizedRef.current;
    mountedRef.current = true;
    prevMinimizedRef.current = minimized;
    if (!isInitialMount && minimized === wasMinimized) return;
    if (isInitialMount && minimized) return;

    const view = el.ownerDocument.defaultView;
    const reduced = skipWindowMotion(view, motion);
    if (dockAnimRef.current) {
      if (reduced) dockAnimRef.current.cancel();
      else dockAnimRef.current.reverse();
      return;
    }
    flipAnimRef.current?.cancel();
    flipAnimRef.current = null;
    if (reduced) return;
    const anchor = isInitialMount ? origin : typeof minimizeTarget === 'function' ? minimizeTarget() : minimizeTarget;

    if (dockMotion && !isInitialMount && view) {
      const dock = anchor ?? { x: view.innerWidth / 2, y: view.innerHeight };
      dockAnimRef.current = startDockMotion(el, dock, minimized, () => {
        dockAnimRef.current = null;
      });
      return;
    }

    if (minimized) {
      const target = anchor ?? origin;
      if (target) {
        const delta = computeOriginDelta(el, target);
        if (delta) {
          el.style.setProperty('--ds-win-min-x', `${Math.round(delta.dx)}px`);
          el.style.setProperty('--ds-win-min-y', `${Math.round(delta.dy)}px`);
        }
      } else {
        el.style.removeProperty('--ds-win-min-x');
        el.style.removeProperty('--ds-win-min-y');
      }
      return;
    }

    el.style.removeProperty('--ds-win-min-x');
    el.style.removeProperty('--ds-win-min-y');

    const launch = anchor ?? origin;
    if (!launch || typeof el.animate !== 'function') return;
    const delta = computeOriginDelta(el, launch);
    if (!delta) return;

    const anim = el.animate(
      [
        {
          opacity: 0,
          transform: `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.sx}, ${delta.sy})`,
        },
        {
          opacity: 1,
          transform: 'translate3d(0, 0, 0) scale(1, 1)',
        },
      ],
      {
        duration: FLIP_OPEN_MS,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    );
    flipAnimRef.current = anim;
    anim.onfinish = () => {
      if (flipAnimRef.current === anim) flipAnimRef.current = null;
    };
    anim.oncancel = () => {
      if (flipAnimRef.current === anim) flipAnimRef.current = null;
    };
  }, [dockMotion, embedded, minimizeTarget, minimized, motion, origin]);

  // 追踪窗口当前可见几何，以便悬浮窗口与嵌入后台模式互切时做无变形 FLIP 过渡。
  useEffect(() => {
    const el = windowRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (flipAnimRef.current || dockAnimRef.current) return;
      lastBoxRef.current = minimized && !embedded ? null : readWindowBox(el);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [embedded, minimized]);

  useLayoutEffect(() => {
    const el = windowRef.current;
    if (!el) return;
    const prevBox = lastBoxRef.current;
    const nextBox = minimized && !embedded ? null : readWindowBox(el);

    if (wasEmbedded === embedded) {
      if (!flipAnimRef.current && !dockAnimRef.current) lastBoxRef.current = nextBox;
      return;
    }

    // 切回浮窗时先读取最终位置供 FLIP 使用，再启用后续分屏和最大化的几何过渡。
    setWasEmbedded(embedded);
    lastBoxRef.current = nextBox;
    const view = el.ownerDocument?.defaultView;
    const reduced = skipWindowMotion(view, motion);
    if (!nextBox || reduced || typeof el.animate !== 'function') return;

    let keyframes: Keyframe[];
    if (embedded) {
      // 悬浮窗口 -> 嵌入后台：用 GPU 裁切由原窗口矩形展开到内容区，避免挤压内部文字。
      if (prevBox) {
        const top = Math.max(0, prevBox.top - nextBox.top);
        const left = Math.max(0, prevBox.left - nextBox.left);
        const right = Math.max(0, nextBox.left + nextBox.width - (prevBox.left + prevBox.width));
        const bottom = Math.max(0, nextBox.top + nextBox.height - (prevBox.top + prevBox.height));
        const visibleW = nextBox.width - left - right;
        const visibleH = nextBox.height - top - bottom;
        const hasInset = top > 2 || right > 2 || bottom > 2 || left > 2;
        keyframes =
          hasInset && visibleW >= 48 && visibleH >= 48
            ? [
                {
                  clipPath: `inset(${Math.round(top)}px ${Math.round(right)}px ${Math.round(bottom)}px ${Math.round(left)}px round 12px)`,
                  opacity: 0.92,
                },
                {
                  clipPath: 'inset(0px 0px 0px 0px round 0px)',
                  opacity: 1,
                },
              ]
            : [
                { opacity: 0.86, transform: 'scale(0.986)' },
                { opacity: 1, transform: 'scale(1)' },
              ];
      } else {
        keyframes = [
          { opacity: 0, transform: 'scale(0.982)' },
          { opacity: 1, transform: 'scale(1)' },
        ];
      }
    } else if (prevBox) {
      // 嵌入后台 -> 悬浮窗口：等比缩放 + 阻尼中心偏移，避免文字拉伸变形。
      const rawScale = Math.min(prevBox.width / nextBox.width, prevBox.height / nextBox.height);
      const startScale = Math.max(1.03, Math.min(1.16, rawScale));
      const prevCx = prevBox.left + prevBox.width / 2;
      const prevCy = prevBox.top + prevBox.height / 2;
      const nextCx = nextBox.left + nextBox.width / 2;
      const nextCy = nextBox.top + nextBox.height / 2;
      const dx = Math.max(-160, Math.min(160, (prevCx - nextCx) * 0.35));
      const dy = Math.max(-120, Math.min(120, (prevCy - nextCy) * 0.35));
      keyframes = [
        {
          transform: `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0) scale(${startScale.toFixed(3)})`,
          ...(maximized ? {} : { borderRadius: '0px' }),
          opacity: 0.94,
        },
        {
          transform: 'translate3d(0, 0, 0) scale(1)',
          ...(maximized ? {} : { borderRadius: 'var(--radius)' }),
          opacity: 1,
        },
      ];
    } else {
      // 后台期间隐藏的其余桌面窗口：柔和浮现回位。
      keyframes = [
        { opacity: 0, transform: 'scale(0.965)' },
        { opacity: 1, transform: 'scale(1)' },
      ];
    }

    flipAnimRef.current?.cancel();
    const anim = el.animate(keyframes, {
      duration: EMBEDDED_FLIP_MS,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    });
    flipAnimRef.current = anim;
    anim.onfinish = () => {
      if (flipAnimRef.current === anim) {
        flipAnimRef.current = null;
        lastBoxRef.current = minimized && !embedded ? null : readWindowBox(el);
      }
    };
    anim.oncancel = () => {
      if (flipAnimRef.current === anim) flipAnimRef.current = null;
    };
  }, [
    active,
    embedded,
    geometry.height,
    geometry.width,
    geometry.x,
    geometry.y,
    maximized,
    minimized,
    motion,
    tile,
    wasEmbedded,
  ]);

  useEffect(
    () => () => {
      dockAnimRef.current?.cancel();
      flipAnimRef.current?.cancel();
      flipAnimRef.current = null;
    },
    [],
  );

  const begin = (e: PointerEvent<HTMLElement>, mode: Gesture) => {
    if (e.button !== 0 || maximized || tile) return;
    if (mode === 'move' && (e.target as HTMLElement).closest('.ds-window-controls, .ds-window-titlebar-actions, .ds-page-tabs'))
      return;
    if (mode !== 'move') {
      e.preventDefault();
      e.stopPropagation();
    }
    dockAnimRef.current?.cancel();
    flipAnimRef.current?.cancel();
    flipAnimRef.current = null;
    gesture.current = { mode, startX: e.clientX, startY: e.clientY, origin: geometry };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const { x, y, width, height } = g.origin;
    if (g.mode === 'move') onGeometryChange?.({ x: x + dx, y: Math.max(0, y + dy), width, height });
    else if (g.mode === 'e') onGeometryChange?.({ x, y, width: Math.max(minWidth, width + dx), height });
    else if (g.mode === 's') onGeometryChange?.({ x, y, width, height: Math.max(minHeight, height + dy) });
    else if (g.mode === 'se')
      onGeometryChange?.({ x, y, width: Math.max(minWidth, width + dx), height: Math.max(minHeight, height + dy) });
    else {
      const nextWidth = Math.max(minWidth, width - dx);
      onGeometryChange?.({ x: x + width - nextWidth, y, width: nextWidth, height });
    }
  };

  const end = (e: PointerEvent<HTMLElement>) => {
    if (!gesture.current) return;
    gesture.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const fullWidth = tile === 'top' || tile === 'bottom';
  const fullHeight = tile === 'left' || tile === 'right';
  const halfHeight = 'calc((100% - var(--ds-maximize-inset, 0px)) / 2)';
  const style: CSSProperties = embedded
    ? {}
    : maximized
      ? {
          left: 0,
          top: 0,
          width: '100%',
          height: 'calc(100% - var(--ds-maximize-inset, 0px))',
          minWidth: 0,
          minHeight: 0,
          zIndex,
        }
      : tile
        ? {
            left: tile.endsWith('right') ? '50%' : 0,
            top: tile.startsWith('bottom') ? halfHeight : 0,
            width: fullWidth ? '100%' : '50%',
            height: fullHeight ? 'calc(100% - var(--ds-maximize-inset, 0px))' : halfHeight,
            minWidth: 0,
            minHeight: 0,
            zIndex,
          }
        : {
            left: geometry.x,
            top: geometry.y,
            width: geometry.width,
            height: geometry.height,
            minWidth,
            minHeight,
            zIndex,
          };

  const drag = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };

  return (
    <section
      ref={windowRef}
      role={embedded ? 'region' : role}
      aria-label={embedded || role === 'dialog' ? title : undefined}
      aria-hidden={(minimized && !embedded) || undefined}
      inert={(minimized && !embedded) || undefined}
      className={cx(
        'ds-window',
        embedded && 'is-embedded',
        !active && !embedded && 'is-inactive',
        maximized && !embedded && 'is-maximized',
        minimized && !embedded && 'is-minimized',
        dockMotion && !embedded && 'has-dock-motion',
        dragging && !embedded && 'is-dragging',
        !wasEmbedded && !embedded && !dragging && 'has-layout-motion',
        origin && !embedded && 'has-flip-origin',
        !embedded && suppressOpenAnim && 'is-mode-transitioned',
        className,
      )}
      data-platform={windowPlatform}
      data-window-motion={motion === 'always' ? motion : undefined}
      data-tile={!embedded && !maximized ? tile : undefined}
      style={style}
      onPointerDownCapture={onFocus}
    >
      {!embedded && (
        <WindowTitlebar
          title={title}
          platform={windowPlatform}
          maximized={maximized}
          onClose={onClose}
          onMinimize={onMinimize}
          onToggleMaximize={onToggleMaximize}
          tile={tile}
          onTileChange={minimized ? undefined : onTileChange}
          onEnterFullscreen={onEnterFullscreen}
          controls={titlebarControls}
          actions={titlebarActions}
          tabs={<div className="ds-window-tabs" ref={setTabsHost} />}
          icon={icon}
          onPointerDown={(event) => begin(event, 'move')}
          onDoubleClick={(e) => {
            if (!(e.target as HTMLElement).closest('.ds-window-controls, .ds-window-titlebar-actions, .ds-page-tabs'))
              onToggleMaximize?.();
          }}
          {...drag}
        />
      )}
      <div className={cx('ds-window-body', !scrollable && 'ds-window-body--contained')}>
        <WindowTabsHost value={embedded ? null : tabsHost}>{children}</WindowTabsHost>
      </div>
      {!maximized && !tile && !embedded && (
        <>
          <div className="ds-resizer ds-resizer--e" onPointerDown={(event) => begin(event, 'e')} {...drag} />
          <div className="ds-resizer ds-resizer--s" onPointerDown={(event) => begin(event, 's')} {...drag} />
          <div className="ds-resizer ds-resizer--w" onPointerDown={(event) => begin(event, 'w')} {...drag} />
          <button
            type="button"
            className="ds-resizer ds-resizer--se"
            aria-label={labels.resize}
            aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
            disabled={!onGeometryChange}
            onKeyDown={(event) => {
              if (
                event.altKey ||
                event.ctrlKey ||
                event.metaKey ||
                !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
              )
                return;
              event.preventDefault();
              event.stopPropagation();
              const step = event.shiftKey ? 50 : 10;
              const width =
                geometry.width + (event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0);
              const height = geometry.height + (event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0);
              onGeometryChange?.({
                ...geometry,
                width: Math.max(minWidth, width),
                height: Math.max(minHeight, height),
              });
            }}
            onPointerDown={(event) => begin(event, 'se')}
            {...drag}
          />
        </>
      )}
    </section>
  );
}
