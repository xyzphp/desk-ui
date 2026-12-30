import { useEffect, useRef } from 'react';
import { waterField } from './glassWater';

const WIDTH = 160;
const HEIGHT = 116;
const MARGIN = 40;
const FPS = 24;

/** Visible cards sample different parts of one small water surface per document. */
function createCurrent(view: Window, context: CanvasRenderingContext2D) {
  const image = context.createImageData(WIDTH + MARGIN, HEIGHT + MARGIN);
  const paint = waterField(image.width, image.height);
  const visible = new Map<CanvasRenderingContext2D, { x: number; y: number }>();
  let frame = 0;
  let last = -1;
  const draw = (now: number) => {
    frame = view.requestAnimationFrame(draw);
    const tick = Math.floor((now * FPS) / 1000);
    if (last === tick) return;
    last = tick;
    paint(now / 1000, image.data);
    visible.forEach(({ x, y }, target) => target.putImageData(image, -x, -y));
  };
  return {
    add(target: CanvasRenderingContext2D, bounds: DOMRectReadOnly) {
      visible.set(target, {
        x: Math.round(Math.abs(bounds.left) * 0.5) % MARGIN,
        y: Math.round(Math.abs(bounds.top) * 0.5) % MARGIN,
      });
      if (!frame) frame = view.requestAnimationFrame(draw);
    },
    remove(target: CanvasRenderingContext2D) {
      visible.delete(target);
      if (!visible.size) {
        view.cancelAnimationFrame(frame);
        frame = 0;
      }
    },
  };
}

const currents = new WeakMap<Document, ReturnType<typeof createCurrent>>();

/** The canvas is behind the content and outside both the blur and the edge-light mask. */
export function GlassCurrent() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const doc = canvas?.ownerDocument;
    const view = doc?.defaultView;
    if (!canvas || !doc || !view?.IntersectionObserver) return;
    let context: CanvasRenderingContext2D | null = null;
    let bounds: DOMRectReadOnly | undefined;
    const stop = () => {
      if (context) currents.get(doc)?.remove(context);
    };
    const sync = () => {
      if (!bounds || doc.hidden || !canvas.isConnected) return stop();
      context ??= canvas.getContext('2d');
      if (!context) return;
      let current = currents.get(doc);
      if (!current) {
        current = createCurrent(view, context);
        currents.set(doc, current);
      }
      current.add(context, bounds);
    };
    const observer = new view.IntersectionObserver((entries) => {
      const entry = entries.at(-1);
      bounds = entry?.isIntersecting && entry.boundingClientRect.width ? entry.boundingClientRect : undefined;
      sync();
    });
    observer.observe(canvas);
    doc.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      doc.removeEventListener('visibilitychange', sync);
      stop();
    };
  }, []);
  return <canvas ref={ref} className="ds-glass-current" width={WIDTH} height={HEIGHT} aria-hidden="true" />;
}
