import { useEffect, type RefObject } from 'react';

/** Pointer highlight feedback uses one frame at a time and a stable hover rectangle without 3D perspective blur. */
export function useDesktopCardTilt(root: RefObject<HTMLElement | null>, enabled: boolean, _maxAngle = 2.5) {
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
      element.style.removeProperty('--ds-card-light-x');
      element.style.removeProperty('--ds-card-light-y');
    };
    const paint = () => {
      frame = 0;
      if (!bounds || !point) return;
      const x = Math.max(-1, Math.min(1, ((point.x - bounds.left) / bounds.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((point.y - bounds.top) / bounds.height) * 2 - 1));
      const lightX = `${((x + 1) * 50).toFixed(2)}%`;
      const lightY = `${((y + 1) * 50).toFixed(2)}%`;
      element.style.setProperty('--ds-card-light-x', lightX);
      element.style.setProperty('--ds-card-light-y', lightY);
      if (element.dataset.glassGlint === 'on') {
        element.style.setProperty('--ds-glint-x', lightX);
        element.style.setProperty('--ds-glint-y', lightY);
      }
    };
    const move = (event: PointerEvent) => {
      if (
        event.pointerType !== 'mouse' ||
        event.buttons !== 0 ||
        doc.hidden ||
        motion?.matches === false ||
        element.dataset.placement === 'note'
      ) {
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
  }, [enabled, root, _maxAngle]);
}
