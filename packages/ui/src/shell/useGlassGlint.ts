import { useEffect, type RefObject } from 'react';
import { createGlassFlow } from './glassFlow';
import { glassPoint, type Point } from './glassSupport';

/** Cards already measure their surface for the edge light. Reuse their frame and coordinates. */
export const cardGlints = new WeakMap<HTMLElement, (rect: DOMRect, point: Point) => void>();

const surfaces = [
  '[data-liquid-panel]:not([data-placement="note"], [data-glass-regular])',
  '.ds-start-menu',
  '.ds-popover.ds-glass-surface:not([data-glass-regular])',
  '.ds-lock-screen[data-surface="card"] .ds-lock-account',
  '.ds-toast.ds-glass-surface',
  '.ds-admin-header-center .ds-mode-switch.ds-segmented--overlay',
  '.ds-glass-bar:not([data-glass-glint-disabled])',
  '.ds-desktop:not([data-dock-style="windows"]) :is(.ds-menubar, .ds-dock)',
  '.ds-desktop[data-dock-style="windows"] .ds-dock-wrap',
].join(',');

/** One pointer tracker per desktop. Keep the last reflection in place while it fades. */
export function useGlassGlint(root: RefObject<HTMLElement | null>, enabled: boolean, glassFlow: boolean) {
  useEffect(() => {
    const desktop = root.current;
    const view = desktop?.ownerDocument.defaultView;
    if (!enabled || !desktop || !view?.matchMedia) return;
    const motion = view.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
    const tiltPointer = view.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const reduced = view.matchMedia(
      '(prefers-reduced-motion: reduce), (prefers-contrast: more), (forced-colors: active), (prefers-reduced-transparency: reduce)',
    );
    const backdrop = view.CSS?.supports?.('backdrop-filter', 'blur(1px)') || view.CSS?.supports?.('-webkit-backdrop-filter', 'blur(1px)');
    const flow = glassFlow && backdrop ? createGlassFlow(desktop, view) : null;
    let active: HTMLElement | null = null;
    let frame = 0;
    let x = 0;
    let y = 0;
    const fading = new Map<HTMLElement, number>();
    const clear = (panel: HTMLElement) => {
      view.clearTimeout(fading.get(panel));
      fading.delete(panel);
      delete panel.dataset.glassGlint;
      panel.style.removeProperty('--ds-glint-x');
      panel.style.removeProperty('--ds-glint-y');
    };
    const leave = () => {
      view.cancelAnimationFrame(frame);
      frame = 0;
      const panel = active;
      active = null;
      if (!panel) return;
      cardGlints.delete(panel);
      panel.dataset.glassGlint = 'out';
      fading.set(panel, view.setTimeout(() => clear(panel), 320));
    };
    const exit = (event: PointerEvent) => {
      if (event.target === active || event.target === desktop) leave();
      if (event.pointerType === 'mouse') flow?.leave(event.target);
    };
    const reset = () => {
      leave();
      flow?.reset();
      fading.forEach((_, panel) => clear(panel));
    };
    const reflect = (rect: DOMRect, point: Point) => {
      if (!active) return;
      flow?.disturb(active, rect, point, false);
      active.style.setProperty('--ds-glint-x', `${(point.x * 100).toFixed(2)}%`);
      active.style.setProperty('--ds-glint-y', `${(point.y * 100).toFixed(2)}%`);
      if (active.dataset.glassGlint !== 'on') active.dataset.glassGlint = 'on';
    };
    const paint = () => {
      frame = 0;
      if (!active) return;
      const rect = active.getBoundingClientRect();
      if (rect.width && rect.height) reflect(rect, glassPoint(rect, x, y));
    };
    const surfaceAt = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof view.Element) || target.closest('.ds-desktop') !== desktop) return null;
      const panel = target.closest<HTMLElement>(surfaces);
      return panel && desktop.contains(panel) && !panel.hasAttribute('data-glass-still') ? panel : null;
    };
    const press = (event: PointerEvent) => {
      leave();
      if (!flow || reduced.matches || event.isPrimary === false || event.button !== 0) return;
      const panel = surfaceAt(event);
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      flow.disturb(panel, rect, glassPoint(rect, event.clientX, event.clientY), true);
    };
    const move = (event: PointerEvent) => {
      if (!motion.matches || reduced.matches || event.pointerType !== 'mouse' || event.buttons) return leave();
      const panel = surfaceAt(event);
      if (panel !== active) {
        leave();
        if (!panel) return;
        view.clearTimeout(fading.get(panel));
        fading.delete(panel);
        active = panel;
      }
      if (!active) return;
      if (active.dataset.cardTilt && tiltPointer.matches) {
        cardGlints.set(active, reflect);
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = view.requestAnimationFrame(paint);
    };
    desktop.addEventListener('pointermove', move, true);
    desktop.addEventListener('pointerleave', exit, true);
    desktop.addEventListener('pointerdown', press, true);
    desktop.addEventListener('pointercancel', reset, true);
    desktop.addEventListener('dragstart', reset, true);
    desktop.ownerDocument.addEventListener('visibilitychange', reset);
    view.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
    tiltPointer.addEventListener('change', reset);
    reduced.addEventListener('change', reset);
    return () => {
      reset();
      desktop.removeEventListener('pointermove', move, true);
      desktop.removeEventListener('pointerleave', exit, true);
      desktop.removeEventListener('pointerdown', press, true);
      desktop.removeEventListener('pointercancel', reset, true);
      desktop.removeEventListener('dragstart', reset, true);
      desktop.ownerDocument.removeEventListener('visibilitychange', reset);
      view.removeEventListener('blur', reset);
      motion.removeEventListener('change', reset);
      tiltPointer.removeEventListener('change', reset);
      reduced.removeEventListener('change', reset);
    };
  }, [root, enabled, glassFlow]);
}
