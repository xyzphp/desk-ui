import { canvasImage, primitive, type Point } from './glassSupport';

/** Only mounted lenses participate. A moving wallpaper keeps the cheaper CSS surface. */
export const glassCentres = new WeakMap<HTMLElement, Element>();

const MAP_SIZE = 160;
const SETTLE_MS = 1350;
let cachedMap: string | undefined;

/**
 * One reusable wave packet. R/G encode the slope of the surface, B the light
 * concentrated just ahead of each crest. Bend the wavefronts slightly so the
 * two shoulders travel at different speeds instead of drawing perfect circles.
 */
function waveMap() {
  if (cachedMap !== undefined) return cachedMap;
  const target = canvasImage(MAP_SIZE, MAP_SIZE);
  if (!target) return '';
  const { data } = target.image;
  for (let row = 0; row < MAP_SIZE; row += 1) {
    for (let column = 0; column < MAP_SIZE; column += 1) {
      const x = (2 * column + 1) / MAP_SIZE - 1;
      const y = (2 * row + 1) / MAP_SIZE - 1;
      const distance = Math.hypot(x, y);
      const radius = distance + 0.055 * Math.sin(5 * x + y) * Math.sin(4 * y - x);
      const envelope = Math.sin(Math.PI * Math.min(distance, 1)) ** 2;
      const phase = radius * 4.6 * Math.PI;
      const slope = distance ? (Math.sin(phase) * envelope) / distance : 0;
      const light = Math.cos(phase) * envelope * (0.78 - 0.3 * (x + y));
      const offset = (row * MAP_SIZE + column) * 4;
      data[offset] = 128 + 127 * x * slope;
      data[offset + 1] = 128 + 127 * y * slope;
      data[offset + 2] = 128 + 127 * light;
      data[offset + 3] = 255;
    }
  }
  target.context.putImageData(target.image, 0, 0);
  cachedMap = target.canvas.toDataURL();
  return cachedMap;
}

interface Wave {
  paint: (x: number, y: number, radius: number, energy: number) => void;
  remove: () => void;
}

/** Insert the wave before the centre blur. The rim still samples the original wallpaper. */
function refract(blur: Element, href: string): Wave {
  const doc = blur.ownerDocument;
  const image = primitive(doc, 'feImage', { href, result: 'wave', preserveAspectRatio: 'none' });
  // Extend the map with neutral grey. Transparent black would shift the entire panel outside the wave.
  const neutral = primitive(doc, 'feColorMatrix', {
    in: 'SourceGraphic',
    result: 'still',
    values: '0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 1',
  });
  const field = primitive(doc, 'feComposite', { in: 'wave', in2: 'still', operator: 'over', result: 'field' });
  const bend = primitive(doc, 'feDisplacementMap', {
    in: 'SourceGraphic',
    in2: 'field',
    result: 'flow',
    xChannelSelector: 'R',
    yChannelSelector: 'G',
  });
  const light = primitive(doc, 'feColorMatrix', {
    in: 'field',
    result: 'caustic',
    values: '0 0 1 0 0  0 0 1 0 0  0 0 1 0 0  0 0 0 0 1',
  });
  const lit = primitive(doc, 'feComposite', {
    in: 'flow',
    in2: 'caustic',
    result: 'water',
    operator: 'arithmetic',
    k2: 1,
  });
  const nodes = [image, neutral, field, bend, light, lit];
  blur.before(...nodes);
  blur.setAttribute('in', 'water');
  return {
    paint(x, y, radius, energy) {
      image.setAttribute('x', (x - radius).toFixed(1));
      image.setAttribute('y', (y - radius * 0.86).toFixed(1));
      image.setAttribute('width', (radius * 2).toFixed(1));
      image.setAttribute('height', (radius * 1.72).toFixed(1));
      bend.setAttribute('scale', (24 * energy).toFixed(2));
      // Add light on the crest and take the same amount away in the trough.
      lit.setAttribute('k3', String(0.24 * energy));
      lit.setAttribute('k4', String(-0.12 * energy));
    },
    remove() {
      blur.setAttribute('in', 'SourceGraphic');
      nodes.forEach((node) => node.remove());
    },
  };
}

function reflect(panel: HTMLElement): Wave {
  panel.dataset.glassWave = '';
  return {
    paint(x, y, radius, energy) {
      panel.style.setProperty('--ds-wave-at', `${x.toFixed(1)}px ${y.toFixed(1)}px`);
      panel.style.setProperty('--ds-wave-size', `${radius.toFixed(1)}px ${(radius * 0.86).toFixed(1)}px`);
      panel.style.setProperty('--ds-wave-light', `${(energy * 100).toFixed(1)}%`);
    },
    remove() {
      delete panel.dataset.glassWave;
      panel.style.removeProperty('--ds-wave-at');
      panel.style.removeProperty('--ds-wave-size');
      panel.style.removeProperty('--ds-wave-light');
    },
  };
}

/** One moving patch per desktop. Travel lags the pointer, then spreads as the surface settles. */
export function createGlassFlow(desktop: HTMLElement, view: Window) {
  let panel: HTMLElement | null = null;
  let wave: Wave | undefined;
  let centre: Element | undefined;
  let frame = 0;
  let last = 0;
  let impulse = 0;
  let pressed = false;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let reach = 0;
  let radius = 0;
  let energy = 0;

  const reset = () => {
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    wave?.remove();
    wave = undefined;
    centre = undefined;
    panel = null;
  };
  const step = (now: number) => {
    if (!panel || !desktop.contains(panel) || panel.hasAttribute('data-glass-still')) return reset();
    const quiet = Math.max(0, now - impulse) / SETTLE_MS;
    if (quiet >= 1) return reset();
    // Resizing or switching wallpaper can replace the underlying lens mid-wave.
    const blur = glassCentres.get(panel);
    if (!wave || centre !== blur) {
      wave?.remove();
      centre = blur;
      const href = blur ? waveMap() : '';
      wave = blur && href ? refract(blur, href) : reflect(panel);
    }
    const delta = Math.max(0, now - last);
    const follow = 1 - Math.exp(-delta / 95);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    last = now;
    const drift = 0.48 + 0.09 * Math.sin(now / 190);
    const spread = pressed ? 1 : 1 - drift * (1 - quiet) ** 3;
    radius += (24 + reach * spread - radius) * (1 - Math.exp(-delta / (pressed ? 500 : 200)));
    const strength = (pressed ? 1 : 0.75) * (1 - quiet) ** 1.6;
    energy += (strength - energy) * (1 - Math.exp(-delta / 68));
    wave.paint(x, y, radius, energy);
    frame = view.requestAnimationFrame(step);
  };
  const disturb = (surface: HTMLElement, rect: DOMRect, point: Point, down: boolean) => {
    if (surface.hasAttribute('data-glass-still') || desktop.ownerDocument.hidden) return;
    if (panel !== surface) reset();
    panel = surface;
    const width = surface.offsetWidth || rect.width;
    const height = surface.offsetHeight || rect.height;
    targetX = point.x * width;
    targetY = point.y * height;
    reach = Math.min(300, Math.max(120, Math.sqrt(width * height) * 0.95));
    pressed = down;
    impulse = view.performance.now();
    if (!frame || down) {
      x = targetX;
      y = targetY;
      radius = 24;
      energy = 0;
      last = impulse - 16;
    }
    if (!frame) frame = view.requestAnimationFrame(step);
  };
  return { disturb, reset };
}
