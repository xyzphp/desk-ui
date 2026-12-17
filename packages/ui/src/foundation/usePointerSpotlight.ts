import { useEffect, type RefObject } from 'react';

/**
 * 鼠标聚光灯：按指针坐标向元素写入 `--ds-spot-x` / `--ds-spot-y` 与 `data-spotlight-active`，
 * 仅在支持悬停的鼠标设备且未开启减弱动效时生效，逐帧节流并缓存悬停矩形避免触发布局抖动。
 */
export function usePointerSpotlight(root: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const element = root.current;
    const doc = element?.ownerDocument;
    const view = doc?.defaultView;
    if (!enabled || !element || !doc || !view) return;
    const motion = view.matchMedia?.('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let bounds: DOMRect | undefined;
    let point: { x: number; y: number } | undefined;
    let frame = 0;

    const reset = () => {
      view.cancelAnimationFrame(frame);
      frame = 0;
      bounds = undefined;
      point = undefined;
      element.removeAttribute('data-spotlight-active');
      element.style.removeProperty('--ds-spot-x');
      element.style.removeProperty('--ds-spot-y');
    };

    const paint = () => {
      frame = 0;
      if (!bounds || !point) return;
      const x = Math.max(0, Math.min(bounds.width, point.x - bounds.left));
      const y = Math.max(0, Math.min(bounds.height, point.y - bounds.top));
      element.style.setProperty('--ds-spot-x', `${x.toFixed(1)}px`);
      element.style.setProperty('--ds-spot-y', `${y.toFixed(1)}px`);
      element.dataset.spotlightActive = 'true';
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.buttons !== 0 || doc.hidden || motion?.matches === false) {
        reset();
        return;
      }
      bounds ??= element.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      point = { x: event.clientX, y: event.clientY };
      if (!frame) frame = view.requestAnimationFrame(paint);
    };

    element.addEventListener('pointermove', move);
    element.addEventListener('pointerleave', reset);
    element.addEventListener('pointerdown', reset);
    element.addEventListener('pointercancel', reset);
    element.addEventListener('dragstart', reset);
    doc.addEventListener('visibilitychange', reset);
    doc.addEventListener('scroll', reset, true);
    view.addEventListener('blur', reset);
    view.addEventListener('resize', reset);
    motion?.addEventListener('change', reset);
    const observer = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(reset) : undefined;
    observer?.observe(element);

    return () => {
      reset();
      observer?.disconnect();
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerleave', reset);
      element.removeEventListener('pointerdown', reset);
      element.removeEventListener('pointercancel', reset);
      element.removeEventListener('dragstart', reset);
      doc.removeEventListener('visibilitychange', reset);
      doc.removeEventListener('scroll', reset, true);
      view.removeEventListener('blur', reset);
      view.removeEventListener('resize', reset);
      motion?.removeEventListener('change', reset);
    };
  }, [enabled, root]);
}
