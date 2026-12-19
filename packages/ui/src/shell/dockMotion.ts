import type { WindowMotionOrigin } from './Window';

function smoothStep(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

const duration = 540;

/** 从窗口上边中点投影。下沿先靠近图标，上沿随后跟进，两侧逐渐收成弧线。 */
export function startDockMotion(el: HTMLElement, target: WindowMotionOrigin, minimized: boolean, onEnd: () => void) {
  const view = el.ownerDocument.defaultView;
  const box = el.getBoundingClientRect();
  const { width, height } = box;
  if (!view?.requestAnimationFrame || width <= 0 || height <= 0) return null;
  const dx = target.x - (box.left + width / 2);
  const dy = target.y - box.top;
  const endScale = Math.min(0.18, Math.max(1, target.width ?? 48) / width);
  const endHeight = Math.min(height * 0.12, Math.max(1, target.height ?? 48) / 2);
  const shoulder = height * 0.14;
  const waist = height * 0.34;
  let position = minimized ? 0 : 1;
  let closing = minimized;
  let previous: number | undefined;
  let frame: number;

  function draw(time: number) {
    const bottom = smoothStep(time / 0.56);
    const top = smoothStep((time - 0.24) / 0.76);
    const topY = (dy - endHeight / 2) * top;
    const bottomY = height + (dy + endHeight / 2 - height) * bottom;
    const topScale = 1 - (1 - endScale) * top;
    const bottomScale = 1 - (1 - endScale) * bottom;

    // 限制透视倍率，避免靠近图标时拉长标题栏。剩余收窄量用贝塞尔曲线裁切。
    const depth = Math.min(1.8, topScale / bottomScale);
    const shear = ((bottom - top) * dx * depth) / height;
    const stretch = (Math.max(1, bottomY - topY) * depth) / height;
    const perspective = (depth - 1) / height;
    const inset = (width / 2) * (1 - (bottomScale * depth) / topScale);
    el.style.transform =
      `translate3d(${dx * top}px, ${topY}px, 0) ` +
      `matrix3d(${topScale},0,0,0, ${shear},${stretch},0,${perspective}, 0,0,1,0, 0,0,0,1)`;
    el.style.clipPath =
      `path("M 0 0 C 0 ${shoulder} ${inset} ${waist} ${inset} ${height} ` +
      `L ${width - inset} ${height} C ${width - inset} ${waist} ${width} ${shoulder} ${width} 0 Z")`;
    el.style.opacity = String(1 - smoothStep((time - 0.88) / 0.12));
  }

  function clear() {
    delete el.dataset.dockMotion;
    el.style.removeProperty('transform');
    el.style.removeProperty('clip-path');
    el.style.removeProperty('opacity');
    onEnd();
  }

  // 从首个可绘制帧计时，窗口切换时较重的同步渲染不消耗动画时长。
  const tick = (now: number) => {
    const elapsed = previous === undefined ? 0 : Math.min(48, now - previous);
    previous = now;
    position += (closing ? elapsed : -elapsed) / duration;
    if (closing ? position >= 1 : position <= 0) {
      clear();
      return;
    }
    draw(position);
    frame = view.requestAnimationFrame(tick);
  };

  el.dataset.dockMotion = '';
  draw(position);
  frame = view.requestAnimationFrame(tick);
  return {
    reverse() {
      closing = !closing;
    },
    cancel() {
      view.cancelAnimationFrame(frame);
      clear();
    },
  };
}
