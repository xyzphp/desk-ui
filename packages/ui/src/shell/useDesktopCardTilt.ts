import { useEffect, type RefObject } from 'react';

/** Pointer feedback uses one frame at a time and a stable hover rectangle to avoid geometry feedback. */
export function useDesktopCardTilt(root: RefObject<HTMLElement | null>, enabled: boolean, maxAngle = 2.5) {
  useEffect(() => {
    const element = root.current;
    const doc = element?.ownerDocument;
    const view = doc?.defaultView;
    if (!enabled || !element || !doc || !view) return;
    const motion = view.matchMedia?.('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let bounds: DOMRect | undefined;
    let point: { x: number; y: number } | undefined;
    let frame = 0;
    const angle = Number.isFinite(maxAngle) ? Math.max(0, Math.min(2.5, maxAngle)) : 2.5;

    const reset = () => {
      view.cancelAnimationFrame(frame);
      frame = 0;
      bounds = undefined;
      point = undefined;
      element.style.removeProperty('--ds-card-tilt-x');
      element.style.removeProperty('--ds-card-tilt-y');
      element.style.removeProperty('--ds-card-light-x');
      element.style.removeProperty('--ds-card-light-y');
      element.style.removeProperty('--ds-card-parallax-x');
      element.style.removeProperty('--ds-card-parallax-y');
    };
    const paint = () => {
      frame = 0;
      if (!bounds || !point) return;
      const x = Math.max(-1, Math.min(1, ((point.x - bounds.left) / bounds.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((point.y - bounds.top) / bounds.height) * 2 - 1));
      element.style.setProperty('--ds-card-tilt-x', `${(-y * angle).toFixed(2)}deg`);
      element.style.setProperty('--ds-card-tilt-y', `${(x * angle).toFixed(2)}deg`);
      const lightX = `${((x + 1) * 50).toFixed(2)}%`;
      const lightY = `${((y + 1) * 50).toFixed(2)}%`;
      element.style.setProperty('--ds-card-light-x', lightX);
      element.style.setProperty('--ds-card-light-y', lightY);
      if (element.dataset.glassGlint === 'on') {
        element.style.setProperty('--ds-glint-x', lightX);
        element.style.setProperty('--ds-glint-y', lightY);
      }
      element.style.setProperty('--ds-card-parallax-x', `${(-x * 3.5).toFixed(2)}px`);
      element.style.setProperty('--ds-card-parallax-y', `${(-y * 3.5).toFixed(2)}px`);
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
  }, [enabled, root, maxAngle]);
}
