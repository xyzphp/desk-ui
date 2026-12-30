import { canvasImage, primitive, type Point } from './glassSupport';
import { waterHeight } from './glassWater';

/** First merge input of each mounted lens. The second input is its stationary rim. */
export const glassCentres = new WeakMap<HTMLElement, Element>();

const MAP_SIZE = 160;
const SETTLE_MS = 1350;
const CARD_FADE_MS = 320;
const maps = new Map<string, string>();

/** A tap spreads outwards. Moving the pointer pulls a fold of the current along behind it. */
function waveMap(pressed: boolean, lens: boolean) {
  const key = `${pressed}/${lens}`;
  const cached = maps.get(key);
  if (cached !== undefined) return cached;
  const target = canvasImage(MAP_SIZE, MAP_SIZE);
  if (!target) return '';
  const { data } = target.image;
  for (let row = 0; row < MAP_SIZE; row += 1) {
    for (let column = 0; column < MAP_SIZE; column += 1) {
      const x = (2 * column + 1) / MAP_SIZE - 1;
      const y = (2 * row + 1) / MAP_SIZE - 1;
      let dx: number;
      let dy: number;
      let light: number;
      if (pressed) {
        const distance = Math.hypot(x, y);
        const radius = distance + 0.065 * Math.sin(5 * x + y) * Math.sin(4 * y - x);
        const phase = radius * 6.4 * Math.PI;
        const amplitude = Math.sin(Math.PI * Math.min(distance, 1)) ** 2;
        const slope = distance ? (Math.sin(phase) * amplitude) / distance : 0;
        dx = x * slope;
        dy = y * slope;
        light = Math.cos(phase) * amplitude * (0.78 - 0.3 * (x + y));
      } else {
        const envelope = Math.max(0, 1 - x * x - y * y) ** 2;
        const u = column * 0.68;
        const v = row * 0.68;
        const height = waterHeight(u, v, 0);
        dx = (waterHeight(u + 1, v, 0) - height) * envelope * 0.7;
        dy = (waterHeight(u, v + 1, 0) - height) * envelope * 0.7;
        light = (dx + dy) * 0.55;
      }
      const offset = (row * MAP_SIZE + column) * 4;
      if (lens) {
        // R/G encode displacement, B carries the signed crest lighting.
        data[offset] = 128 + 127 * dx;
        data[offset + 1] = 128 + 127 * dy;
        data[offset + 2] = 128 + 127 * light;
        data[offset + 3] = 255;
      } else {
        data.fill(light > 0 ? 255 : 0, offset, offset + 3);
        data[offset + 3] = 80 * Math.abs(light);
      }
    }
  }
  target.context.putImageData(target.image, 0, 0);
  const href = target.canvas.toDataURL();
  maps.set(key, href);
  return href;
}

interface Wave {
  paint: (x: number, y: number, radius: number, energy: number) => void;
  remove: () => void;
}

/** Refract the softened wallpaper so the blur cannot wash out the crests. */
function refract(centre: Element, href: string): Wave {
  const doc = centre.ownerDocument;
  const image = primitive(doc, 'feImage', { href, result: 'wave', preserveAspectRatio: 'none' });
  // Extend the map with neutral grey. Transparent black would shift the entire panel outside the wave.
  const neutral = primitive(doc, 'feColorMatrix', {
    in: 'blurred',
    result: 'still',
    values: '0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 1',
  });
  const field = primitive(doc, 'feComposite', { in: 'wave', in2: 'still', operator: 'over', result: 'field' });
  const bend = primitive(doc, 'feDisplacementMap', {
    in: 'blurred',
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
  centre.parentElement!.before(...nodes);
  centre.setAttribute('in', 'water');
  return {
    paint(x, y, radius, energy) {
      image.setAttribute('x', (x - radius).toFixed(1));
      image.setAttribute('y', (y - radius * 0.86).toFixed(1));
      image.setAttribute('width', (radius * 2).toFixed(1));
      image.setAttribute('height', (radius * 1.72).toFixed(1));
      bend.setAttribute('scale', (32 * energy).toFixed(2));
      // Add light on the crest and take the same amount away in the trough.
      lit.setAttribute('k3', String(0.32 * energy));
      lit.setAttribute('k4', String(-0.16 * energy));
    },
    remove() {
      centre.setAttribute('in', 'blurred');
      nodes.forEach((node) => node.remove());
    },
  };
}

function reflect(panel: HTMLElement, href: string): Wave {
  panel.dataset.glassWave = '';
  panel.style.setProperty('--ds-wave-image', `url("${href}")`);
  return {
    paint(x, y, radius, energy) {
      panel.style.setProperty('--ds-wave-offset', `${(x - radius).toFixed(1)}px ${(y - radius * 0.86).toFixed(1)}px`);
      panel.style.setProperty('--ds-wave-size', `${(radius * 2).toFixed(1)}px ${(radius * 1.72).toFixed(1)}px`);
      panel.style.setProperty('--ds-wave-light', energy.toFixed(3));
    },
    remove() {
      delete panel.dataset.glassWave;
      panel.style.removeProperty('--ds-wave-image');
      panel.style.removeProperty('--ds-wave-offset');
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
  let fadeUntil = 0;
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
  const leave = (target: EventTarget | null) => {
    if (panel === target && panel?.classList.contains('ds-desktop-card')) {
      fadeUntil = view.performance.now() + CARD_FADE_MS;
    }
  };
  const step = (now: number) => {
    if (!panel || !desktop.contains(panel) || panel.hasAttribute('data-glass-still')) return reset();
    const quiet = Math.max(0, now - impulse) / SETTLE_MS;
    const fade = fadeUntil ? Math.min(1, (fadeUntil - now) / CARD_FADE_MS) : 1;
    if (quiet >= 1 || fade <= 0) return reset();
    // Resizing or switching wallpaper can replace the underlying lens mid-wave.
    const input = glassCentres.get(panel);
    if (!wave || centre !== input) {
      wave?.remove();
      centre = input;
      const href = waveMap(pressed, !!input);
      if (!href) return reset();
      wave = input ? refract(input, href) : reflect(panel, href);
    }
    const delta = Math.max(0, now - last);
    const follow = 1 - Math.exp(-delta / 95);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    last = now;
    const spread = pressed ? 1 : 0.65 + 0.35 * quiet;
    radius += (24 + reach * spread - radius) * (1 - Math.exp(-delta / (pressed ? 500 : 160)));
    const strength = (pressed ? 1 : 0.75) * (1 - quiet) ** 1.6;
    energy += (strength - energy) * (1 - Math.exp(-delta / 68));
    const drift = pressed ? 0 : quiet * reach * 0.38;
    wave.paint(x + drift, y + 0.27 * drift, radius, energy * fade ** 2);
    frame = view.requestAnimationFrame(step);
  };
  const disturb = (surface: HTMLElement, rect: DOMRect, point: Point, down: boolean) => {
    if (surface.hasAttribute('data-glass-still') || desktop.ownerDocument.hidden) return;
    if (panel !== surface || pressed !== down) reset();
    panel = surface;
    const width = surface.offsetWidth || rect.width;
    const height = surface.offsetHeight || rect.height;
    targetX = point.x * width;
    targetY = point.y * height;
    reach = Math.min(300, Math.max(120, Math.sqrt(width * height) * 0.95));
    pressed = down;
    impulse = view.performance.now();
    fadeUntil = 0;
    if (!frame || down) {
      x = targetX;
      y = targetY;
      radius = 24;
      energy = 0;
      last = impulse - 16;
    }
    if (!frame) frame = view.requestAnimationFrame(step);
  };
  return { disturb, leave, reset };
}
