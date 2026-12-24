import {
  createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { Icon } from '../foundation/Icon';
import { useLatest } from '../foundation/useLatest';
import { useLabels } from '../foundation/ConfigProvider';
import { usePointerGesture, type PointerPoint } from '../foundation/usePointerGesture';
import { useDesktop } from '../shell/Desktop';
import { Button } from './Button';
import { useToastQueue, type ToastController, type ToastEntry, type ToastCloseReason } from './useToastQueue';

export interface ToastLabels { close: string; region: string }
const ToastContext = createContext<ToastController | null>(null);
const ViewportContext = createContext<ReactNode>(null);
const icons = { info: 'info', success: 'circle-check', warning: 'triangle-alert', error: 'circle-alert' } as const;

export interface ToastProps {
  item: ToastEntry;
  glass?: boolean;
  onDismiss: (id: string, reason: ToastCloseReason) => void;
  labels?: Partial<ToastLabels>;
  /** 已从队列移除，只播放离场动画。 */
  leaving?: boolean;
  onLeft?: () => void;
}

/** 触屏向右滑过这个距离就关闭。 */
const swipeDistance = 72;

/** 单条消息：可见后计时，悬停、内部焦点、标签页隐藏时暂停。 */
export function Toast({ item, onDismiss, labels: overrides, glass, leaving = false, onLeft }: ToastProps) {
  const desktop = useDesktop();
  const liquid = glass && desktop.cardStyle === 'liquid';
  const labels = useLabels('toast', overrides);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(() => document.hidden);
  const duration = item.duration ?? (item.busy ? 0 : item.action ? 8000 : 5000);
  const total = Number.isFinite(duration) ? Math.max(0, duration) : 5000;
  const remaining = useRef(total);
  const version = useRef(item.version);
  const node = useRef<HTMLElement>(null);
  const swiped = useRef(false);
  const opened = useRef(false);
  const latest = useLatest({ item, onDismiss, onLeft });
  useEffect(() => {
    if (!opened.current) { opened.current = true; latest.current.item.onOpen?.(); }
    const visibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [latest]);
  useEffect(() => {
    if (version.current !== item.version) {
      version.current = item.version;
      remaining.current = total;
    }
    if (duration <= 0 || leaving || hovered || focused || hidden) return;
    const start = Date.now();
    const timer = setTimeout(() => latest.current.onDismiss(latest.current.item.id, 'timeout'), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - start));
    };
  }, [duration, total, item.version, leaving, hovered, focused, hidden, latest]);
  useLayoutEffect(() => {
    if (!leaving || !node.current) return;
    return leave(node.current, () => latest.current.onLeft?.());
  }, [leaving, latest]);
  const slide = (x: number) => {
    node.current?.style.setProperty('--ds-toast-slide', `${x}px`);
    node.current?.toggleAttribute('data-toast-swiping', x > 0);
  };
  const gesture = usePointerGesture<PointerPoint>({
    move: (from, point) => { swiped.current = true; slide(Math.max(0, point.x - from.x)); },
    finish: (from, point) => {
      if (point.x - from.x >= swipeDistance) onDismiss(item.id, 'dismiss');
      else slide(0);
    },
    cancel: () => slide(0),
  }, 8);
  const tone = item.tone ?? 'info';
  return <article
    ref={node}
    inert={leaving || undefined}
    aria-busy={item.busy || undefined}
    data-toast-liquid={liquid || undefined}
    className={`ds-toast ds-toast--${tone}${glass ? ' ds-glass-surface' : ''}`}
    onPointerDown={(event) => {
      swiped.current = false;
      // 鼠标拖动用来选中文字，只有触屏和手写笔滑动关闭。
      if (event.pointerType === 'mouse' || (event.target as Element).closest('.ds-toast-close, .ds-toast-action')) return;
      gesture.start(event, { x: event.clientX, y: event.clientY });
    }}
    onClickCapture={(event) => {
      if (!swiped.current) return;
      swiped.current = false;
      event.preventDefault();
      event.stopPropagation();
    }}
    onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)}
    onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
  >
    <Icon name={item.busy ? 'loader-circle' : icons[tone]} className={item.busy ? 'ds-toast-busy' : undefined} />
    <div className="ds-toast-content" role={tone === 'error' ? 'alert' : 'status'} aria-atomic="true">
      <strong>{item.title}</strong>
      {item.message && <p>{item.message}</p>}
    </div>
    {item.onActivate && <button type="button" className="ds-toast-activate" aria-label={item.title} onClick={() => {
      onDismiss(item.id, 'activate');
      item.onActivate?.();
    }} />}
    {item.action && <Button size="sm" className="ds-toast-action" onClick={() => {
      onDismiss(item.id, 'action');
      item.action?.onAction();
    }}>{item.action.label}</Button>}
    <button
      type="button" className="ds-toast-close" aria-label={labels.close}
      onClick={() => onDismiss(item.id, 'dismiss')}
    ><Icon name="x" /></button>
  </article>;
}

/** 淡出并向右滑走，同时让出位置；减少动态效果或浏览器不支持时立即结束。返回清理函数。 */
function leave(node: HTMLElement, done: () => void) {
  const view = node.ownerDocument.defaultView;
  if (typeof node.animate !== 'function' || view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    done();
    return;
  }
  const { transform, opacity } = getComputedStyle(node);
  const gap = node.parentElement ? parseFloat(getComputedStyle(node.parentElement).rowGap) || 0 : 0;
  const animation = node.animate(
    [
      { opacity, transform, marginBottom: '0px' },
      { opacity: 0, transform: 'translate3d(64px, 0, 0) scale(.97)', marginBottom: `${-(node.offsetHeight + gap)}px` },
    ],
    { duration: 220, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' },
  );
  animation.onfinish = done;
  return () => {
    animation.onfinish = null;
    animation.cancel();
  };
}

interface ShownToast { item: ToastEntry; leaving: boolean }
const keyOf = (item: ToastEntry) => item.serial ?? item.id;

/** 队列里已移除的消息留在原位播放离场动画，其余保持先后顺序。 */
function mergeShown(shown: readonly ShownToast[], visible: readonly ToastEntry[]) {
  const rest = new Map(visible.map((item) => [keyOf(item), item]));
  const next = shown.map(({ item }): ShownToast => {
    const live = rest.get(keyOf(item));
    rest.delete(keyOf(item));
    return live ? { item: live, leaving: false } : { item, leaving: true };
  });
  return [...next, ...[...rest.values()].map((item): ShownToast => ({ item, leaving: false }))];
}

function ToastList({ entries, limit, glass, labels, onDismiss }: {
  entries: readonly ToastEntry[]; limit: number; glass?: boolean; labels: ToastLabels; onDismiss: ToastProps['onDismiss'];
}) {
  const visible = useMemo(() => entries.slice(0, limit), [entries, limit]);
  const [previous, setPrevious] = useState(visible);
  const [shown, setShown] = useState(() => mergeShown([], visible));
  if (previous !== visible) {
    setPrevious(visible);
    setShown(mergeShown(shown, visible));
  }
  return <div className="ds-toast-viewport" role="region" aria-label={labels.region}>
    {shown.map(({ item, leaving }) => <Toast
      key={keyOf(item)} item={item} glass={glass} labels={labels} onDismiss={onDismiss} leaving={leaving}
      onLeft={() => setShown((current) => current.filter((entry) => !entry.leaving || keyOf(entry.item) !== keyOf(item)))}
    />)}
  </div>;
}

export interface ToastProviderProps {
  children: ReactNode;
  /** Render one ToastViewport inside the target desktop instead of the default viewport. */
  desktopViewport?: boolean;
  maxVisible?: number;
  labels?: Partial<ToastLabels>;
}

/** 在桌面或工作区根部挂载；不保存私有内容，锁屏时宿主调用 clear 或卸载。 */
export function ToastProvider({ children, maxVisible = 3, labels: overrides, desktopViewport }: ToastProviderProps) {
  const labels = useLabels('toast', overrides);
  const { entries, notify, dismiss, clear } = useToastQueue();
  const controller = useMemo(() => ({ notify, dismiss, clear }), [notify, dismiss, clear]);
  const limit = Number.isFinite(maxVisible) ? Math.max(1, Math.min(10, Math.floor(maxVisible))) : 3;
  const viewport = <ToastList entries={entries} limit={limit} glass={desktopViewport} labels={labels} onDismiss={dismiss} />;
  return <ToastContext.Provider value={controller}>
    <ViewportContext.Provider value={desktopViewport ? viewport : null}>{children}</ViewportContext.Provider>
    {!desktopViewport && viewport}
  </ToastContext.Provider>;
}

export function ToastViewport() {
  return useContext(ViewportContext);
}

export function useToast(): ToastController {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast requires ToastProvider');
  return value;
}
