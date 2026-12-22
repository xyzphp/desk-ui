import { useEffect, type RefObject } from 'react';

const surfaces = [
  '[data-liquid-panel]:not([data-placement="note"], [data-glass-regular])',
  '.ds-start-menu',
  '.ds-toast.ds-glass-surface',
  '.ds-admin-header-center .ds-mode-switch.ds-segmented--overlay',
  '.ds-glass-bar:not([data-glass-glint-disabled])',
  '.ds-desktop:not([data-dock-style="windows"]) :is(.ds-menubar, .ds-dock)',
  '.ds-desktop[data-dock-style="windows"] .ds-dock-wrap',
].join(',');

/** One pointer tracker per desktop. Keep the last reflection in place while it fades. */
export function useGlassGlint(root: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const desktop = root.current;
    const view = desktop?.ownerDocument.defaultView;
    if (!enabled || !desktop || !view?.matchMedia) return;
    const motion = view.matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
    const tiltPointer = view.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const contrast = view.matchMedia('(prefers-contrast: more), (forced-colors: active), (prefers-reduced-transparency: reduce)');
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
      panel.dataset.glassGlint = 'out';
      fading.set(panel, view.setTimeout(() => clear(panel), 320));
    };
    const reset = () => {
      leave();
      fading.forEach((_, panel) => clear(panel));
    };
    const paint = () => {
      frame = 0;
      if (!active) return;
      const rect = active.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      active.style.setProperty('--ds-glint-x', `${((x - rect.left) * 100) / rect.width}%`);
      active.style.setProperty('--ds-glint-y', `${((y - rect.top) * 100) / rect.height}%`);
      if (active.dataset.glassGlint !== 'on') active.dataset.glassGlint = 'on';
    };
    const move = (event: PointerEvent) => {
      if (!motion.matches || contrast.matches || event.pointerType !== 'mouse' || event.buttons) return leave();
      const target = event.target;
      if (!(target instanceof view.Element) || target.closest('.ds-desktop') !== desktop) return leave();
      const panel = target.closest<HTMLElement>(surfaces);
      if (panel !== active) {
        leave();
        if (!panel || !desktop.contains(panel)) return;
        view.clearTimeout(fading.get(panel));
        fading.delete(panel);
        active = panel;
      }
      if (!active) return;
      // Tilt already measures the stable card bounds and paints the glint in its frame.
      if (active.dataset.cardTilt && tiltPointer.matches) {
        if (active.dataset.glassGlint !== 'on') active.dataset.glassGlint = 'on';
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = view.requestAnimationFrame(paint);
    };
    desktop.addEventListener('pointermove', move, true);
    desktop.addEventListener('pointerleave', leave);
    desktop.addEventListener('pointerdown', leave, true);
    desktop.addEventListener('pointercancel', leave, true);
    view.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
    contrast.addEventListener('change', reset);
    return () => {
      reset();
      desktop.removeEventListener('pointermove', move, true);
      desktop.removeEventListener('pointerleave', leave);
      desktop.removeEventListener('pointerdown', leave, true);
      desktop.removeEventListener('pointercancel', leave, true);
      view.removeEventListener('blur', reset);
      motion.removeEventListener('change', reset);
      contrast.removeEventListener('change', reset);
    };
  }, [root, enabled]);
}
