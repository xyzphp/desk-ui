import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useDesktop } from './Desktop';
import { useLatest } from '../foundation/useLatest';
import { cx } from '../foundation/cx';
import { useLabels } from '../foundation/ConfigProvider';
import { Icon, type IconName } from '../foundation/Icon';
import { safeImage } from '../foundation/safeImage';
import { useGlassRefraction, withRefraction } from './useGlassRefraction';

export interface MenuBarProps extends ComponentProps<'header'> {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  island?: { label: string; status: ReactNode; home?: { label: string; onSelect: () => void } };
}

export interface ShowDesktopButtonProps {
  label: string;
  onActivate: () => void;
}

/** 作为 Desktop 的直接子元素使用，避开窗口和程序坞各自的层叠上下文。 */
export function ShowDesktopButton({ label, onActivate }: ShowDesktopButtonProps) {
  const { dockStyle } = useDesktop();
  const activate = useLatest(onActivate);
  const timer = useRef<number | undefined>(undefined);
  const hovered = useRef(false);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => {
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('blur', cancel);
      cancel();
    };
  }, [dockStyle]);
  return (
    <button
      type="button"
      className="ds-show-desktop"
      data-style={dockStyle}
      title={label}
      aria-label={label}
      onPointerEnter={(event) => {
        if (dockStyle !== 'macos' || event.pointerType !== 'mouse' || event.buttons) return;
        cancel();
        hovered.current = false;
        timer.current = window.setTimeout(() => {
          hovered.current = true;
          activate.current();
        }, 350);
      }}
      onPointerDown={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onDragEnter={cancel}
      onClick={(event) => {
        cancel();
        if (dockStyle === 'macos' && hovered.current && event.detail > 0) {
          hovered.current = false;
          return;
        }
        onActivate();
      }}
    />
  );
}

/** 顶部菜单栏（Windows 风格下为底部任务栏的左右控件）。左：标志与当前应用名；中：模式切换；右：控件与时钟。 */
export function MenuBar({ left, center, right, island, className, ref, style, ...rest }: MenuBarProps) {
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current!, []);
  const refraction = useGlassRefraction(root);
  return (
    <header ref={root} className={cx('ds-menubar', className)} data-island={island ? true : undefined}
      style={withRefraction(style, refraction)} {...rest}
      onTouchStartCapture={event => {
        if ((event.target as Element).closest('[data-phone-app] .ds-phone-island > button:first-child')) return;
        rest.onTouchStartCapture?.(event);
      }}>
      <div className="ds-menubar-left">{left}</div>
      <div className="ds-menubar-center">{center}</div>
      {island ? <PhoneIsland {...island}>{right}</PhoneIsland> : <div className="ds-menubar-right">{right}</div>}
    </header>
  );
}

function PhoneIsland({ label, status, home, children }: NonNullable<MenuBarProps['island']> & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const pull = useRef<number | null>(null);
  const dragged = useRef(false);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    // Collapsing the island moves the app. Let the tapped control receive its click first.
    const inApp = !!root.current?.closest('[data-phone-app]');
    const dismissEvent = inApp ? 'click' : 'pointerdown';
    const outside = (event: Event) => {
      if (inApp && event.type === 'focusin' && event.target instanceof Element && !event.target.matches(':focus-visible')) return;
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener(dismissEvent, outside, true);
    document.addEventListener('focusin', outside, true);
    return () => {
      document.removeEventListener(dismissEvent, outside, true);
      document.removeEventListener('focusin', outside, true);
    };
  }, [open]);
  return (
    <div ref={root} className="ds-menubar-right ds-phone-island" data-open={open || undefined}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.stopPropagation();
          setOpen(false);
          toggle.current?.focus();
        }
      }}>
      <MenuBarIconButton ref={toggle} icon="chevron-down" label={label} aria-expanded={open}
        aria-controls={id}
        onPointerDown={event => {
          dragged.current = false;
          if (!event.isPrimary || event.button !== 0 || !event.currentTarget.closest('[data-phone-app]')) return;
          pull.current = event.clientY;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (pull.current === null || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const dy = event.clientY - pull.current;
          if (Math.abs(dy) < 10) return;
          dragged.current = true;
          setOpen(dy > 0);
        }}
        onLostPointerCapture={() => { pull.current = null; }}
        onClick={event => {
          if (!event.detail || !dragged.current) setOpen(value => !value);
        }} />
      <div className="ds-island-actions" id={id} inert={!open}>
        <div>
          {home && <MenuBarIconButton icon="house" label={home.label} onClick={() => {
            setOpen(false);
            toggle.current?.focus({ preventScroll: true });
            home.onSelect();
          }} />}
          {children}
        </div>
      </div>
      {status}
    </div>
  );
}

export interface MenuBarLogoProps extends ComponentProps<'button'> {
  active?: boolean;
  avatar?: string;
  image?: string;
  fallbackImage?: string;
}

/** 左上角标志按钮，通常放头像或品牌图，点击展开系统菜单。 */
export function MenuBarLogo({ active, avatar, image, fallbackImage, children, className, type = 'button', ...rest }: MenuBarLogoProps) {
  const sources = [safeImage(avatar), safeImage(image), safeImage(fallbackImage)];
  return <button type={type} className={cx('ds-menubar-logo', active && 'is-active', className)} {...rest}>
    <MenuBarImage key={JSON.stringify(sources)} sources={sources} fallback={children} />
  </button>;
}

function MenuBarImage({ sources, fallback }: { sources: (string | undefined)[]; fallback: ReactNode }) {
  const [failed, setFailed] = useState<string[]>([]);
  const index = sources.findIndex((source) => source && !failed.includes(source));
  const source = sources[index];
  return source ? <img src={source} alt="" draggable={false} decoding="async" referrerPolicy="no-referrer"
    className={cx('ds-menubar-image', index === 0 && 'is-avatar')}
    onError={() => setFailed((previous) => [...previous, source])} /> : fallback;
}

/** 当前应用名（粗体）。 */
export function MenuBarApp({ className, ...rest }: ComponentProps<'div'>) {
  return <div className={cx('ds-menubar-app', className)} {...rest} />;
}

export interface MenuBarIconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: IconName;
  label: string;
}

/** 右侧图标按钮（主题、控制中心、Dock 开关…）。 */
export function MenuBarIconButton({ icon, label, className, type = 'button', ...rest }: MenuBarIconButtonProps) {
  return (
    <button type={type} className={cx('ds-menubar-item', 'ds-menubar-icon', className)} aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

export interface MenuBarClockProps extends Omit<ComponentProps<'button'>, 'children'> {
  date?: string;
  time: string;
}

/** 日期与时间按钮，点击展开日历。 */
export function MenuBarClock({ date, time, className, type = 'button', ...rest }: MenuBarClockProps) {
  const labels = useLabels('menuBar');
  return (
    <button type={type} className={cx('ds-menubar-item', 'ds-menubar-clock', className)} aria-label={labels.clock} {...rest}>
      <span>{date}</span>
      <span>{time}</span>
    </button>
  );
}
