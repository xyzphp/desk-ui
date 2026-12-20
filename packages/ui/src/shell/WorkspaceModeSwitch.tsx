import { useLayoutEffect, useRef } from 'react';
import { SegmentedControl, type SegmentedControlProps } from './Pickers';

export interface ModeCapsuleRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const CAPSULE_GLIDE_MS = 580;

export interface WorkspaceModeSwitchProps<T extends string = string> {
  options: SegmentedControlProps<T>['options'];
  value: T;
  /** 跨工作区切换时上一模式的值，用于保持选中滑块的连续动效。 */
  initialValue?: T;
  /** 切换前模式胶囊的视口矩形，用于让胶囊从上一位置平滑落位。 */
  initialRect?: ModeCapsuleRect;
  variant?: SegmentedControlProps<T>['variant'];
  ariaLabel: string;
  onChange: (mode: T) => void;
  onReorder: (order: readonly T[]) => void;
}

/** 桌面与后台共用的工作模式胶囊，支持键盘切换、横向滚动和跨顶栏落位动效。 */
export function WorkspaceModeSwitch<T extends string = string>({
  options,
  value,
  initialValue,
  initialRect,
  variant,
  ariaLabel,
  onChange,
  onReorder,
}: WorkspaceModeSwitchProps<T>) {
  const slotRef = useRef<HTMLDivElement>(null);
  const order = options.map((option) => option.value).join('\0');

  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot) return;
    const reveal = () => {
      const current = slot.querySelector('button:focus-visible') ?? slot.querySelector('button[aria-pressed="true"]');
      if (!current || slot.scrollWidth <= slot.clientWidth) return;
      const bounds = slot.getBoundingClientRect();
      const rect = current.getBoundingClientRect();
      if (rect.left < bounds.left) slot.scrollLeft += rect.left - bounds.left;
      else if (rect.right > bounds.right) slot.scrollLeft += rect.right - bounds.right;
    };
    reveal();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(reveal);
    observer.observe(slot);
    return () => observer.disconnect();
  }, [value, order]);

  useLayoutEffect(() => {
    const el = slotRef.current;
    if (!el || !initialRect || typeof el.animate !== 'function') return;
    const view = el.ownerDocument?.defaultView;
    if (view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const next = el.getBoundingClientRect();
    if (next.width <= 0 || next.height <= 0) return;
    const rawDx = initialRect.left + initialRect.width / 2 - (next.left + next.width / 2);
    const rawDy = initialRect.top + initialRect.height / 2 - (next.top + next.height / 2);
    if (Math.abs(rawDx) < 1 && Math.abs(rawDy) < 1) return;
    const dx = Math.max(-240, Math.min(240, rawDx));
    const dy = Math.max(-80, Math.min(80, rawDy));
    const animation = el.animate(
      [
        { transform: `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' },
      ],
      {
        duration: CAPSULE_GLIDE_MS,
        easing: 'cubic-bezier(0.34, 1.45, 0.64, 1)',
      },
    );
    return () => animation.cancel();
  }, [initialRect]);

  return (
    <div
      ref={slotRef}
      className="ds-mode-switch-slot"
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.nativeEvent.isComposing) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        const buttons = Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-segment-value]:enabled'),
        );
        const index = buttons.findIndex((button) => button === event.target);
        if (index < 0) return;
        event.preventDefault();
        const next = buttons[index + (event.key === 'ArrowLeft' ? -1 : 1)];
        next?.focus();
        next?.click();
      }}
      onWheel={(event) => {
        const slot = event.currentTarget;
        if (!event.ctrlKey && !event.deltaX && slot.scrollWidth > slot.clientWidth) slot.scrollLeft += event.deltaY;
      }}
    >
      <SegmentedControl
        variant={variant}
        className="ds-mode-switch"
        aria-label={ariaLabel}
        options={options}
        value={value}
        initialValue={initialValue}
        onChange={onChange}
        onReorder={onReorder}
      />
    </div>
  );
}
