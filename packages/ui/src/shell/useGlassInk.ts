import { useEffect, type RefObject } from 'react';

// Convert sRGB to linear light before comparing black and white text contrast.
const linear = Array.from({ length: 256 }, (_, byte) => {
  const v = byte / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
const whitePanel = '[data-glass-white]';
const adaptive = '[data-glass-adaptive]';
const floating = `${adaptive}, .ds-start-menu`;
const localInk = `${adaptive} :is([data-glass-region], .ds-notification-center-fields > :is(.ds-inline, .ds-notification-center-count, .ds-empty))`;
const panels = [
  whitePanel,
  adaptive,
  '.ds-start-menu',
  localInk,
  '[data-glass-controls]',
  '[data-liquid-panel]:not([data-placement="note"], [data-glass-regular])',
  '.ds-lock-screen[data-surface="card"] .ds-lock-account',
].join(',');
const tray = [
  '[data-dock-style="windows"] .ds-menubar-right',
  '.ds-desktop:not([data-dock-style="windows"]) .ds-menubar:not([data-compact])',
  '.ds-menubar[data-compact] > .ds-menubar-right',
].join(',');
// The light taskbar keeps one tone from end to end: its text turns dark or white instead of being veiled.
const lightTray = '[data-card-style="frosted"][data-dock-style="windows"] .ds-menubar:not([data-compact]) > .ds-menubar-right';
const regions = [
  tray,
  panels,
  '[data-dock-style="windows"] .ds-menubar-left > :is(button, .ds-menubar-app)',
  '.ds-glass-bar .ds-segmented--overlay',
].join(',');

function isWidget(node: HTMLElement) {
  return node.matches('[data-liquid-panel]:is(.ds-desktop-card, .ds-widget-frame, .ds-glass-surface)') &&
    !node.closest('[data-glass-scene], [data-glass-regular]');
}

function usesLightInk(node: HTMLElement) {
  return !!node.closest(whitePanel) || isWidget(node) || (node.matches(tray) && !node.matches(lightTray)) || node.matches('.ds-start-menu') ||
    node.matches('.ds-desktop[data-card-style="liquid"] .ds-glass-bar .ds-segmented--overlay');
}

const shadeStops = ['--ds-veil-top', '--ds-veil-middle', '--ds-veil-bottom'];

function clearShade(node: HTMLElement) {
  node.style.removeProperty('--ds-tray-shade');
  for (const stop of shadeStops) node.style.removeProperty(stop);
}

// Average small neighborhoods so isolated highlights don't darken an entire panel.
function sampleBands(pixels: Uint8ClampedArray, width: number, left: number, top: number, end: number, bottom: number) {
  const bands = shadeStops.map(() => ({ sum: 0, squares: 0, count: 0 }));
  for (let y = top; y < bottom; y += 3) {
    const band = bands[Math.floor(3 * (y - top) / (bottom - top))]!;
    for (let x = left; x < end; x += 3) {
      let sum = 0, count = 0;
      for (let j = y; j < Math.min(y + 3, bottom); j++) {
        for (let i = x; i < Math.min(x + 3, end); i++) {
          const p = (j * width + i) * 4;
          sum += pixels[p]! * .2126 + pixels[p + 1]! * .7152 + pixels[p + 2]! * .0722;
          count++;
        }
      }
      const light = sum / count;
      band.sum += light;
      band.squares += light * light;
      band.count++;
    }
  }
  const stops = bands.map(({ sum, squares, count }) => {
    if (!count) return undefined;
    const mean = sum / count;
    const spread = Math.sqrt(Math.max(0, squares / count - mean * mean));
    return { mean, spread };
  });
  return stops.map(stop => stop ?? stops[0]!);
}

function currentFrame(wall: HTMLElement, dark: boolean) {
  const media = wall.querySelector('.ds-wallpaper-media');
  const layer = media?.querySelector(`[data-theme-variant="${media.hasAttribute('data-night') ? 'dark' : 'light'}"]`);
  return (
    media?.querySelector<HTMLVideoElement>(':scope > video[data-playing]:not(.ds-wallpaper-glass-loop)') ??
    layer?.querySelector<HTMLVideoElement>('video[data-playing]') ??
    layer?.querySelector('img') ??
    media?.querySelector<HTMLImageElement>('.ds-wallpaper-photo[data-entering]') ??
    media?.querySelector<HTMLImageElement>('.ds-wallpaper-photo:not([data-pending])') ??
    wall.querySelector<HTMLImageElement>(`:is(.ds-aq-backdrop, .ds-gx-painting)[data-kind="${dark ? 'night' : 'day'}"]`)
  );
}

/** 元素用 CSS 画的背景：内置壁纸的 SVG，或登录页默认背景这样的渐变。没有时返回 undefined。 */
export function backgroundURL(background: string, width: number, height: number) {
  const file = /^url\("([^"]+)"\)/.exec(background)?.[1];
  if (file || !background.includes('gradient(')) return file;
  // 渐变只有浏览器自己能画准，放进 SVG 后就能当作图片读取。
  const style = `width:100%;height:100%;background:${background}`.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%">` +
    `<div xmlns="http://www.w3.org/1999/xhtml" style="${style}"></div></foreignObject></svg>`);
}

// 只缩采本地壁纸，按 cover 的居中裁切映射到各段文字。浅色和深色使用不同切换阈值，避免视频闪字。
export function useGlassInk(root: RefObject<HTMLElement | null>, enabled: boolean, url?: string,
  setDim?: (percent: number) => void, dark = false) {
  useEffect(() => {
    const desktop = root.current;
    const wall = desktop?.querySelector<HTMLElement>(':scope > .ds-wallpaper');
    if ((!enabled && !setDim) || !desktop || !wall) return;
    let lastDim = -1;
    function reportDim(percent: number, video = false) {
      if (!setDim || percent === lastDim || (video && lastDim > 0 && percent > 0 && Math.abs(lastDim - percent) < 4)) return;
      lastDim = percent;
      setDim(percent);
    }
    const canvas = document.createElement('canvas');
    const width = 256;
    canvas.width = width;
    const height = 144;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const image = url ? new Image() : undefined;
    // 内置壁纸含多层模糊，缩小保存一份，之后每次取色都不用重画。
    const painted = document.createElement('canvas');
    let paintedURL = '';
    let paintedReady = false;
    function paintedBackground(node: HTMLElement, box: DOMRect) {
      // 尺寸取整，避免缩放窗口时逐像素重画渐变。
      const next = backgroundURL(getComputedStyle(node).backgroundImage, width, Math.round((width * box.height) / box.width / 8) * 8) ?? '';
      if (next !== paintedURL) {
        paintedURL = next;
        paintedReady = false;
        if (next) {
          const picture = new Image();
          picture.onload = () => {
            if (paintedURL !== next || !picture.naturalWidth) return;
            painted.width = width * 2;
            painted.height = Math.round((painted.width * picture.naturalHeight) / picture.naturalWidth);
            painted.getContext('2d')?.drawImage(picture, 0, 0, painted.width, painted.height);
            paintedReady = true;
            schedule();
          };
          picture.src = next;
        }
      }
      return paintedReady ? painted : undefined;
    }
    const clear = () =>
      desktop.querySelectorAll<HTMLElement>('[data-glass-ink], [data-glass-busy], [data-glass-sampled]').forEach((node) => {
        delete node.dataset.glassSampled;
        delete node.dataset.glassInk;
        delete node.dataset.glassBusy;
        clearShade(node);
      });
    const fallback = () => {
      reportDim(0);
      if (!enabled) return;
      for (const node of desktop.querySelectorAll<HTMLElement>(regions)) {
        const pale = desktop.dataset.cardStyle === 'frosted' && parseFloat(getComputedStyle(node).getPropertyValue('--ds-surface-tint')) > 46;
        delete node.dataset.glassBusy;
        clearShade(node);
        if (node.closest(adaptive)) {
          delete node.dataset.glassSampled;
          delete node.dataset.glassInk;
          continue;
        }
        // Without a sample the tray keeps white text on its default veil.
        node.dataset.glassInk = pale && !usesLightInk(node) && !node.matches(tray) ? 'dark' : 'light';
      }
    };
    let frame = 0;
    let timer = 0;
    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(update);
    }
    function update() {
      frame = 0;
      window.clearTimeout(timer);
      if (!wall || !desktop || !ctx || document.hidden) return;
      const scene = desktop.querySelector<HTMLElement>('[data-glass-scene]');
      const backdrop = scene?.querySelector<HTMLElement>('.ds-wallpaper') ?? scene ?? wall;
      const slide = scene?.querySelector<HTMLImageElement>('img[data-glass-image]');
      const box = backdrop.getBoundingClientRect();
      const drawn = scene?.dataset.glassFrom || !box.width || !box.height ? undefined : backdrop;
      const source = slide ?? currentFrame(backdrop, dark) ?? image ?? (drawn && paintedBackground(drawn, box));
      // Keep the current tint between a poster URL change and its load/error event.
      if (source instanceof HTMLImageElement && !source.complete) return;
      if (scene) reportDim(0);
      // 绘制场景没有可直接读取的图片，图片也可能还没载入。使用深色壁纸预设，并保留反色字影。
      if (!source && (backdrop !== scene || paintedURL)) return fallback();
      const video = source instanceof HTMLVideoElement;
      // 静态底图取一次就够，只有会动的画面需要定时重取。
      if ((video && !source.paused) || (source !== painted && backdrop.classList.contains('is-animated')))
        timer = window.setTimeout(schedule, 650);
      const w = video ? source.videoWidth : source === painted ? painted.width : ((source as HTMLImageElement | undefined)?.naturalWidth ?? width);
      const h = video ? source.videoHeight : source === painted ? painted.height : ((source as HTMLImageElement | undefined)?.naturalHeight ?? height);
      if (!w || !h || !box.width || !box.height) return fallback();
      const fit = slide && getComputedStyle(slide).objectFit;
      const scale = (fit === 'contain' ? Math.min : Math.max)(box.width / w, box.height / h);
      const sw = box.width / scale;
      const sh = box.height / scale;
      let pixels: Uint8ClampedArray;
      try {
        ctx.clearRect(0, 0, width, height);
        if (scene) {
          const { glassFrom, glassTo, glassAngle } = scene.dataset;
          ctx.fillStyle = getComputedStyle(scene).backgroundColor;
          if (glassFrom && glassTo) {
            const angle = (Number(glassAngle) * Math.PI) / 180;
            const x = Math.sin(angle),
              y = -Math.cos(angle);
            const length = Math.abs(box.width * x) + Math.abs(box.height * y);
            const dx = (x * length) / box.width,
              dy = (y * length) / box.height;
            const gradient = ctx.createLinearGradient(
              (width * (1 - dx)) / 2,
              (height * (1 - dy)) / 2,
              (width * (1 + dx)) / 2,
              (height * (1 + dy)) / 2,
            );
            gradient.addColorStop(0, glassFrom);
            gradient.addColorStop(1, glassTo);
            ctx.fillStyle = gradient;
          }
          ctx.fillRect(0, 0, width, height);
        }
        if (source) {
          ctx.filter = getComputedStyle(slide?.parentElement ?? (source === image || source === painted ? backdrop : source)).filter;
          if (fit === 'fill') ctx.drawImage(source, 0, 0, width, height);
          else ctx.drawImage(source, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, width, height);
          ctx.filter = 'none';
          // 内置壁纸按原样显示，不自动压暗。
          if (source === painted) reportDim(0);
          else if (setDim && !scene) {
            // Use the unmasked frame so the previous dimming never feeds back into the next decision.
            const raw = ctx.getImageData(0, 0, width, height).data;
            let sum = 0;
            for (let p = 0; p < raw.length; p += 4)
              sum += raw[p]! * .2126 + raw[p + 1]! * .7152 + raw[p + 2]! * .0722;
            const mean = sum / (width * height);
            reportDim(dark ? 0 : Math.max(0, Math.min(24, Math.round((mean - 128) / 8) * 2)), video);
          }
          if (!enabled) return;
          const overlay = scene?.querySelector('[data-glass-overlay]');
          ctx.fillStyle = overlay
            ? getComputedStyle(overlay).backgroundColor
            : getComputedStyle(backdrop, '::before').backgroundColor;
          ctx.fillRect(0, 0, width, height);
        }
        pixels = ctx.getImageData(0, 0, width, height).data;
      } catch {
        canvas.width = width;
        return fallback();
      }
      const changes = new Map<HTMLElement, string>();
      const details = new Map<HTMLElement, boolean>();
      const shades = new Map<HTMLElement, number[]>();
      const trayShades = new Map<HTMLElement, number>();
      const overlays = new Map<HTMLElement, { stops: number[]; top: number; height: number; opacity: number }>();
      const above = new Float32Array(width);
      ctx.fillStyle = getComputedStyle(desktop).getPropertyValue('--ds-clear-panel-base').trim() || 'white';
      ctx.fillRect(0, 0, 1, 1);
      const base = ctx.getImageData(0, 0, 1, 1).data;
      for (const node of desktop.querySelectorAll<HTMLElement>(regions)) {
        // 只采样图标覆盖的区域，排除两侧的点击留白。
        const glyph = node.closest('.ds-menubar') && node.querySelector(':scope > .ds-icon');
        const rect = (glyph || node).getBoundingClientRect();
        const panel = node.closest<HTMLElement>(adaptive);
        const startMenu = node.matches('.ds-start-menu');
        if (panel === node || startMenu) {
          const covered = Array.from(desktop.querySelectorAll('.ds-window')).some(win => {
            const r = win.getBoundingClientRect();
            return r.width && r.height && r.left < rect.right && r.right > rect.left &&
              r.top < rect.bottom && r.bottom > rect.top && getComputedStyle(win).visibility !== 'hidden';
          });
          if (covered || rect.left < box.left || rect.right > box.right || !rect.height || !rect.width) {
            delete node.dataset.glassSampled;
            clearShade(node);
            if (startMenu) node.dataset.glassInk = 'light';
            continue;
          }
        }
        const overlay = panel && overlays.get(panel);
        if (panel && panel !== node && !overlay) {
          delete node.dataset.glassInk;
          continue;
        }
        if (!rect.width || !rect.height) continue;
        const x = ((rect.left - box.left) * width) / box.width;
        const y = ((rect.top - box.top) * height) / box.height;
        const end = Math.min(width, x + (rect.width * width) / box.width);
        const bottom = Math.min(height, y + (rect.height * height) / box.height);
        let sum = 0;
        let count = 0;
        let edges = 0;
        const widget = isWidget(node);
        const firstRow = Math.max(0, Math.floor(y));
        const left = Math.max(0, Math.floor(x));
        if (left >= end || firstRow >= bottom) continue;
        if (node.matches(lightTray)) trayShades.set(node, 0);
        else if (node.matches(tray)) {
          const dark = desktop.dataset.cardStyle === 'liquid';
          const opacity = parseFloat(getComputedStyle(node).getPropertyValue('--ds-system-bar-tint')) / 100;
          const bands = sampleBands(pixels, width, left, firstRow, end, bottom);
          const bright = Math.max(...bands.map(({ mean, spread }) => mean + spread));
          const brightness = dark && desktop.dataset.dockStyle === 'windows' ? .64 : 1;
          const light = bright * brightness * (1 - opacity) + (dark ? 24 : 255) * opacity;
          trayShades.set(node, Math.min(55, Math.max(0, Math.ceil((1 - 115 / Math.max(1, light)) * 20) * 5)));
          if (node.dataset.glassInk !== 'light') changes.set(node, 'light');
          continue;
        }
        const fixedWhite = node.matches(whitePanel);
        if (fixedWhite || widget || startMenu || panel === node) {
          const bands = sampleBands(pixels, width, left, firstRow, end, bottom);
          if (panel === node) {
            const stops = bands.map(({ mean }, index) => {
              const old = node.style.getPropertyValue(shadeStops[index]!);
              const threshold = !old ? 125 : old.includes('highlight') ? 110 : 140;
              return mean >= threshold ? 255 : 0;
            });
            const opacity = parseFloat(getComputedStyle(node).getPropertyValue('--ds-notice-tint')) / 100;
            overlays.set(node, { stops, top: y, height: bottom - y, opacity });
            continue;
          }
          shades.set(node, bands.map(({ mean, spread }) => {
            if (fixedWhite) {
              const brightness = Math.max(1, mean + spread);
              return Math.min(65, Math.max(6, Math.ceil((1 - 112 / brightness) * 20) * 5));
            }
            const light = Math.max(1, mean + spread);
            const shade = Math.ceil((1 - (startMenu ? 108 : 112) / light) * 20) * 5;
            return startMenu ? Math.min(60, Math.max(12, shade)) : Math.min(50, Math.max(0, shade));
          }));
        }
        const tint = overlay ? overlay.opacity : widget || startMenu ? 0
          : (parseFloat(getComputedStyle(node).getPropertyValue('--ds-surface-tint')) || 0) / 100;
        let veil: number | undefined;
        const channel = (p: number, c: number) => linear[Math.round(pixels[p + c]! * (1 - tint) + (veil ?? base[c]!) * tint)]!;
        for (let j = firstRow; j < bottom; j++) {
          if (overlay) {
            // Match the CSS gradient at the centers of the three sampled bands.
            const pos = Math.min(2, Math.max(0, 3 * (j + .5 - overlay.top) / overlay.height - .5));
            const index = Math.min(1, Math.floor(pos));
            veil = overlay.stops[index]! * (1 - pos + index) + overlay.stops[index + 1]! * (pos - index);
          }
          let previous: number | undefined;
          for (let i = Math.max(0, Math.floor(x)); i < end; i++) {
            const p = (j * width + i) * 4;
            const light = channel(p, 0) * 0.2126 + channel(p, 1) * 0.7152 + channel(p, 2) * 0.0722;
            edges += Math.max(previous === undefined ? 0 : Math.abs(light - previous), j === firstRow ? 0 : Math.abs(light - above[i]!));
            above[i] = light;
            previous = light;
            sum += light;
            count++;
          }
        }
        const old = node.dataset.glassInk;
        if (!count) continue;
        if (!panel && node.matches(panels + ',.ds-start-menu')) {
          const busy = edges / count > (node.hasAttribute('data-glass-busy') ? 0.04 : 0.07);
          details.set(node, busy);
        }
        const luminance = sum / count;
        const black = (luminance + 0.05) / 0.05;
        const white = 1.05 / (luminance + 0.05);
        const ink = usesLightInk(node) ? 'light'
          : old && Math.min(black, white) >= 4.5 ? old : white > black ? 'light' : 'dark';
        if (old !== ink) changes.set(node, ink);
      }
      changes.forEach((ink, node) => {
        node.dataset.glassInk = ink;
      });
      details.forEach((busy, node) => node.toggleAttribute('data-glass-busy', busy));
      trayShades.forEach((shade, node) => {
        const previous = parseFloat(node.style.getPropertyValue('--ds-tray-shade'));
        if (!Number.isFinite(previous) || Math.abs(previous - shade) >= (video ? 10 : 5))
          node.style.setProperty('--ds-tray-shade', shade + '%');
      });
      overlays.forEach(({ stops }, node) => {
        node.toggleAttribute('data-glass-sampled', true);
        stops.forEach((value, index) => node.style.setProperty(shadeStops[index]!, value ? 'var(--ds-highlight)' : 'var(--ds-shade)'));
      });
      shades.forEach((values, node) => {
        shadeStops.forEach((stop, index) => {
          const shade = values[index]!;
          const previous = parseFloat(node.style.getPropertyValue(stop));
          if (!Number.isFinite(previous) || Math.abs(previous - shade) >= (video ? 10 : 5))
            node.style.setProperty(stop, shade + '%');
        });
      });
    }
    if (image && url) {
      image.onload = schedule;
      image.onerror = schedule;
      image.src = url;
    }
    const mutations = new MutationObserver(schedule);
    mutations.observe(wall, {
      subtree: true,
      childList: true,
      attributes: true,
      // class：切换内置壁纸只换类名。
      attributeFilter: ['src', 'class', 'data-night', 'data-playing', 'data-pending', 'data-night-tint'],
    });
    const scene = desktop.querySelector('[data-glass-scene]');
    if (scene) mutations.observe(scene, { attributes: true, attributeFilter: ['style', 'class'] });
    mutations.observe(desktop, {
      attributes: true,
      attributeFilter: ['style', 'data-card-style', 'data-dock-style', 'data-dock-align', 'data-glass-clarity'],
      childList: true,
    });
    const layout = new ResizeObserver(schedule);
    const positions = new MutationObserver((records) => {
      // Sample again on drop instead of resampling all glass surfaces on each touch frame.
      if (records.some(({ target }) => !(target instanceof Element &&
        target.matches('[data-phone] .ds-pager-cell[data-dragging]')))) schedule();
    });
    function trackPanels() {
      if (!desktop) return;
      for (const card of desktop.querySelectorAll<HTMLElement>('[data-glass-ink]')) {
        if (!card.matches(regions)) {
          delete card.dataset.glassInk;
          delete card.dataset.glassBusy;
          clearShade(card);
        }
      }
      positions.disconnect();
      layout.disconnect();
      layout.observe(desktop);
      desktop.querySelectorAll(tray).forEach(node => layout.observe(node));
      for (const card of desktop.querySelectorAll(panels)) {
        layout.observe(card);
        const slot = card.closest('.ds-grid-desktop-widget-slot') ?? card.closest('[data-widget-container]');
        if (slot) positions.observe(slot, { attributes: true, attributeFilter: ['style', 'hidden', 'data-dragging'] });
      }
      if (desktop.querySelector(floating)) {
        for (const win of desktop.querySelectorAll('.ds-window')) {
          layout.observe(win);
          positions.observe(win, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        }
      }
      schedule();
    }
    trackPanels();
    const menus = new MutationObserver((records) => {
      const tracked = desktop.querySelector(floating) ? `${panels}, .ds-window` : panels;
      if (
        records.some(
          (record) =>
            record.type === 'attributes' ||
            Array.from(record.addedNodes).some(
              (node) => node instanceof Element && (node.matches(tracked) || node.querySelector(tracked)),
            ) ||
            Array.from(record.removedNodes).some(
              (node) => node instanceof Element && (node.matches(tracked) || node.querySelector(tracked)),
            ),
        )
      ) {
        trackPanels();
      }
      if (
        records.some(
          (record) =>
            (record.target instanceof Element && record.target.closest(`${adaptive}, .ds-start-menu, .ds-menubar, .ds-glass-bar`)) ||
            Array.from(record.addedNodes).some(
              (node) => node instanceof Element && node.matches('.ds-start-menu, .ds-menubar, .ds-glass-bar'),
            ),
        )
      )
        schedule();
    });
    menus.observe(desktop, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        'data-dock-style',
        'data-compact',
        'data-liquid-panel',
        'data-glass-image',
        'data-glass-from',
        'data-glass-to',
        'data-glass-angle',
        'data-surface',
        'data-night',
        'data-playing',
        'data-pending',
        'data-night-tint',
      ],
    });
    const opened = (event: AnimationEvent) => {
      if (event.target instanceof Element && (event.target.matches(panels + ',.ds-start-menu') || event.target.querySelector(adaptive))) schedule();
    };
    desktop.addEventListener('animationend', opened);
    // Panels in a scrolling page move over the wallpaper; sample again once the page rests.
    let rest = 0;
    const scrolled = (event: Event) => {
      if (!(event.target instanceof Element) || !event.target.querySelector('.ds-glass-surface[data-liquid-panel]')) return;
      window.clearTimeout(rest);
      rest = window.setTimeout(schedule, 120);
    };
    desktop.addEventListener('scroll', scrolled, { capture: true, passive: true });
    const settled = (event: TransitionEvent) => {
      if (event.propertyName === 'filter' || event.propertyName === 'opacity') schedule();
    };
    wall.addEventListener('transitionend', settled);
    desktop.addEventListener('load', schedule, true);
    desktop.addEventListener('error', schedule, true);
    document.addEventListener('visibilitychange', schedule);
    schedule();
    return () => {
      if (image) image.onload = image.onerror = null;
      mutations.disconnect();
      positions.disconnect();
      menus.disconnect();
      layout.disconnect();
      desktop.removeEventListener('animationend', opened);
      desktop.removeEventListener('scroll', scrolled, true);
      window.clearTimeout(rest);
      wall.removeEventListener('transitionend', settled);
      desktop.removeEventListener('load', schedule, true);
      desktop.removeEventListener('error', schedule, true);
      document.removeEventListener('visibilitychange', schedule);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      clear();
    };
  }, [root, enabled, url, setDim, dark]);
}
