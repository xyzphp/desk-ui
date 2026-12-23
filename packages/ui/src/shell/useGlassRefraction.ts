import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { useVisualEffectsPreferences } from '../foundation/useVisualEffectsPreferences';
import { useDesktop } from './Desktop';
import { supportsGlassRefraction, withoutBlur } from './glassSupport';
export { supportsGlassRefraction } from './glassSupport';

/**
 * 折射玻璃：用一层 SVG 滤镜接管玻璃表面的 backdrop-filter 与底色。
 * - 中间：轻度模糊，保证文字可读。
 * - 边缘：按凸透镜弯折背景，红、绿、蓝弯折幅度不同，形成色散；贴着桌面边缘的边（通栏菜单栏、任务栏、靠边侧栏）不折。
 * - 底色：文字表面按局部背景亮度补偿，再叠加透明度滑块控制的基础底色。
 * - 高光：按边缘法线在滤镜里计算；开启 pointer 时只在鼠标附近的那段边缘亮起（光源朝向鼠标），并有一圈跟随鼠标的彩虹光晕。
 *
 * 只有 Chromium 内核会渲染 backdrop-filter 里引用的 SVG 滤镜；其他浏览器、强制色、高对比度与降低透明度时不启用，
 * 表面保持 CSS 玻璃（折射玻璃在浅色主题下是毛玻璃，暗色主题下是液态玻璃）。
 *
 * 表面在 CSS 里声明下面几个变量，滤镜按它们取材质：
 * - `--ds-refraction-surface`：表面原有的 backdrop-filter；为空或 none 时不启用，例如实色卡片、纸张便签。
 * - `--ds-refraction-tint`：表面底色，必须是单一颜色；不是颜色时保留 CSS 背景。
 * - `--ds-refraction-blur`：中间的模糊半径。
 */
export interface GlassRefractionOptions {
  /** 是否启用；仅显式传入 true 时启用。 */
  enabled?: boolean;
  /** 高光转向鼠标，并显示跟随鼠标的彩虹光晕；只响应鼠标。 */
  pointer?: boolean;
  /** 材质在 Desktop 之外变化时（例如卡片自己的 cardStyle）换一个值，重新读取 CSS 变量。 */
  materialKey?: string;
  /** 最外圈的最大位移，单位 px；边缘被压窄时按比例缩小。 */
  strength?: number;
  /** 贴着桌面边缘的一侧不弯折，用于顶栏和任务栏，默认 true。悬浮面板可能暂时在屏幕外（翻页、自动隐藏），应设为 false。 */
  attached?: boolean;
  /** 从边缘向内参与折射的宽度，单位 px；最多取短边的 24%。 */
  bezel?: number;
  /** 红光比绿光多弯、蓝光比绿光少弯的位移差，单位 px；0 表示没有色散。 */
  dispersion?: number;
  /** 中间的模糊半径，单位 px；缺省读取 `--ds-refraction-blur`。 */
  blur?: number;
  /** 边缘高光强度，0–1。 */
  highlight?: number;
  /** 光晕强度，0–1。 */
  glow?: number;
}

export interface GlassRefraction {
  /** 浏览器能渲染折射。 */
  supported: boolean;
  /** 系统要求强制色、高对比度或降低透明度，此时不启用。 */
  reduced: boolean;
  /** 已启用；滤镜准备好之前 style 仍为 undefined。 */
  active: boolean;
  /** 合并到玻璃元素上的内联样式。 */
  style: CSSProperties | undefined;
}

interface Point {
  x: number;
  y: number;
}

interface Surface {
  blur: number;
  tone: string;
  tint: string | null;
  contrast: string;
}

interface Maps {
  map: string;
  /** 只有计算高光的表面才生成。 */
  normals: string;
}

/** 贴着桌面边缘的边，按上、右、下、左。 */
interface Edges {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

interface Settings {
  pointer: boolean;
  attached: boolean;
  strength: number;
  bezel: number;
  dispersion: number;
  blur: number | undefined;
  highlight: number;
  glow: number;
  instant: boolean;
}

interface Look {
  backdrop: string;
  transparent: boolean;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULTS = { strength: 46, bezel: 22, dispersion: 2.4, highlight: 0.62, glow: 0.17 } as const;
/**
 * 桌面上的玻璃统一只弯折边缘，高光用 CSS 画，也不做色散：滤镜工序减到最少，
 * 卡片倾斜、拖动和翻页时才来得及逐帧重算。动态壁纸下整体停用，见 Desktop 的 glassLens。
 * 顶栏和任务栏太窄，弯折几乎看不见；菜单和通知接近实色。它们只共用高光与阴影。
 */
export const panelRefraction = { dispersion: 0, highlight: 0, attached: false } satisfies GlassRefractionOptions;
/** 边缘宽度最多占短边的比例；菜单栏这类窄条也只在边上折一点。 */
const BEZEL_SHARE = 0.24;
const MIN_BEZEL = 4;
/** 边缘只留一点模糊做抗锯齿，弯折画面保持清楚；中间模糊较重时边缘跟着加一点，两边接得上。 */
const RIM_BLUR = 0.8;
const RIM_BLUR_SHARE = 0.16;
const rimBlur = (blur: number) => Math.max(RIM_BLUR, blur * RIM_BLUR_SHARE);
/** 离桌面边缘这么近（px）就算贴边。 */
const FLUSH_TOLERANCE = 1;
/** 弯折曲线的指数：越大，弯折越集中在最外圈。 */
const BEND_EXPONENT = 2.2;
/** 边缘最外圈的倾斜角；越靠外越陡，高光落在外圈。 */
const MAX_TILT = (50 * Math.PI) / 180;
/** 高光的锐利程度，越大高光带越细。 */
const SHINE_EXPONENT = 38;
/** 补光（主光对侧）相对主光的亮度。 */
const FILL_WEIGHT = 0.48;
/** 光源仰角；取低一些，平面部分几乎没有高光，只有朝向光源的倾斜边缘会亮。 */
const LIGHT_ELEVATION = 25;
/** 鼠标不在表面上时的光源方向：左上。 */
const RESTING_LIGHT: Point = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };
/** 鼠标附近高光的范围半径，单位 px：只有这一圈里的边缘被鼠标照亮，长边不会整条发白。 */
const SPOT_RADIUS = 140;
const SPOT_SIZE = 128;
/** 鼠标移入、移出时光晕淡入淡出的时长，单位 ms。 */
const FADE_MS = 320;
/** 光晕的衰减：点光源离表面的高度（px）与衰减指数。 */
const GLOW_HEIGHT = 160;
const GLOW_FALLOFF = 4;
/** 彩虹光晕的半径，单位 px；图片按 RAINBOW_SIZE 生成后放大显示，渐变放大后依然平滑。 */
const RAINBOW_RADIUS = 260;
const RAINBOW_SIZE = 256;
/** 彩虹的饱和度；不取满，颜色柔和一些。 */
const RAINBOW_SATURATION = 0.38;
/** 尺寸连续变化（Dock 放大图标、拖动改变窗口）时，先拉伸旧图，停下这么久后再重新生成。 */
const RESIZE_SETTLE_MS = 140;
const MAP_CACHE_LIMIT = 32;
/**
 * 贴图相对表面的比例。背景重绘时浏览器会逐帧上传整张贴图，这是滤镜里最贵的一步；
 * 弯折本身平滑，半尺寸放大后看不出差别。高光需要清晰的法线，仍用原尺寸。
 */
const MAP_SCALE = 0.5;
/** 只保留一个颜色通道、透明度不变的颜色矩阵，三路相加后还原成完整画面。 */
const CHANNEL = {
  red: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0',
  green: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0',
  blue: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0',
};
/** 把位移图 B 通道的边缘权重搬到透明度，得到只覆盖边缘的一圈。 */
const RING = '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0';
/** 把灰度高光的亮度同步到透明度，避免平坦玻璃内部因 Alpha=1 在光斑或滤镜边界形成矩形暗框。 */
const LUMA_ALPHA = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  1 0 0 0 0';

const mapCache = new Map<string, Maps>();
const definitions = new WeakMap<Document, SVGSVGElement>();
let rainbowCache: string | undefined;
let spotCache: string | undefined;

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

const normalize = (point: Point, fallback: Point): Point => {
  const length = Math.hypot(point.x, point.y);
  return length > 1e-3 ? { x: point.x / length, y: point.y / length } : fallback;
};

/** 光线方向与视线（正对屏幕）的半角向量，用于 Blinn-Phong 高光。direction 为光源所在方向，y 向下。 */
function halfVector(direction: Point) {
  const elevation = (LIGHT_ELEVATION * Math.PI) / 180;
  const x = Math.cos(elevation) * direction.x;
  const y = Math.cos(elevation) * direction.y;
  const z = Math.sin(elevation) + 1;
  const size = Math.hypot(x, y, z);
  return { x: x / size, y: y / size, z: z / size };
}

/**
 * 把法线图换算成「法线 · 半角向量」的颜色矩阵，三个颜色通道得到同一个灰度值。
 * 法线图里 x = 2R - 1、y = 2G - 1、z = B，展开后是 R / G / B 的线性组合加常数。
 */
function shineMatrix(direction: Point) {
  const half = halfVector(direction);
  const row = [2 * half.x, 2 * half.y, half.z, 0, -(half.x + half.y)].map((value) => value.toFixed(4)).join(' ');
  return `${row}  ${row}  ${row}  0 0 0 0 1`;
}

/** 按表面声明的 CSS 变量取材质；表面没有玻璃时返回 null。 */
function readSurface(element: HTMLElement, blur: number | undefined): Surface | null {
  const style = getComputedStyle(element);
  const value = style.getPropertyValue('--ds-refraction-surface').trim();
  if (!value || value === 'none' || value === 'initial') return null;
  const own = /blur\(\s*([\d.]+)px\s*\)/.exec(value);
  const token = Number.parseFloat(style.getPropertyValue('--ds-refraction-blur'));
  const tint = style.getPropertyValue('--ds-refraction-tint').trim();
  return {
    contrast: style.getPropertyValue('--ds-refraction-contrast').trim(),
    blur: blur ?? (Number.isFinite(token) ? token : own ? Number(own[1]) : 0),
    tone: withoutBlur(value),
    tint: tint && CSS.supports('color', tint) ? tint : null,
  };
}

function canvasImage(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  return context ? { canvas, context, image: context.createImageData(width, height) } : null;
}

/** HSV 转 RGB，各分量 0–1；hue 以圈为单位。 */
function hsv(hue: number, saturation: number, value: number) {
  const channel = (n: number) => {
    const k = (n + hue * 6) % 6;
    return value - value * saturation * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [channel(5), channel(3), channel(1)] as const;
}

/**
 * 彩虹光晕图（黑底，滤色叠加时黑色不起作用）：中心是白色光心，向外饱和度升高、按角度排出色相，
 * 亮度按点光源衰减并在半径处收到 0。只生成一次，所有表面共用。
 */
function rainbowImage() {
  if (rainbowCache !== undefined) return rainbowCache;
  const target = canvasImage(RAINBOW_SIZE, RAINBOW_SIZE);
  if (!target) return (rainbowCache = '');
  const scale = (RAINBOW_RADIUS * 2) / RAINBOW_SIZE;
  const half = RAINBOW_SIZE / 2;
  for (let y = 0; y < RAINBOW_SIZE; y += 1) {
    for (let x = 0; x < RAINBOW_SIZE; x += 1) {
      const dx = (x + 0.5 - half) * scale;
      const dy = (y + 0.5 - half) * scale;
      const distance = Math.hypot(dx, dy);
      const falloff =
        (GLOW_HEIGHT / Math.hypot(GLOW_HEIGHT, distance)) ** GLOW_FALLOFF *
        (1 - smoothstep(RAINBOW_RADIUS * 0.8, RAINBOW_RADIUS, distance));
      const saturation = RAINBOW_SATURATION * smoothstep(0, RAINBOW_RADIUS * 0.2, distance);
      const [red, green, blue] = hsv(Math.atan2(dy, dx) / (2 * Math.PI) + 0.5, saturation, 1);
      const offset = (y * RAINBOW_SIZE + x) * 4;
      // 透明通道同步按径向衰减归零（PNG 为非预乘 RGBA），避免方形滤镜区域在半透明玻璃上露出矩形暗框。
      target.image.data[offset] = red * 255;
      target.image.data[offset + 1] = green * 255;
      target.image.data[offset + 2] = blue * 255;
      target.image.data[offset + 3] = falloff * 255;
    }
  }
  target.context.putImageData(target.image, 0, 0);
  return (rainbowCache = target.canvas.toDataURL());
}

/** 鼠标高光的范围图：中心白、向外平滑变黑，只生成一次。 */
function spotImage() {
  if (spotCache !== undefined) return spotCache;
  const target = canvasImage(SPOT_SIZE, SPOT_SIZE);
  if (!target) return (spotCache = '');
  const half = SPOT_SIZE / 2;
  for (let y = 0; y < SPOT_SIZE; y += 1) {
    for (let x = 0; x < SPOT_SIZE; x += 1) {
      const value = (1 - smoothstep(0, half, Math.hypot(x + 0.5 - half, y + 0.5 - half))) * 255;
      const offset = (y * SPOT_SIZE + x) * 4;
      target.image.data[offset] = 255;
      target.image.data[offset + 1] = 255;
      target.image.data[offset + 2] = 255;
      target.image.data[offset + 3] = value;
    }
  }
  target.context.putImageData(target.image, 0, 0);
  return (spotCache = target.canvas.toDataURL());
}

/**
 * 按圆角矩形生成两张图，同尺寸的表面共用缓存：
 * - 位移图：R / G 编码 x / y 位移（128 表示不动），越靠外越向内侧取样；B 是边缘权重。
 * - 法线图：把边缘当作向外倾斜的凸面，记录每个像素的法线，供滤镜按任意光源方向算高光。
 */
function refractionMaps(
  width: number,
  height: number,
  radius: number,
  bezel: number,
  edges: Edges,
  lit: boolean,
): Maps | null {
  const key = `${mapKey(width, height, radius, bezel, edges)}${lit ? 'n' : ''}`;
  const cached = mapCache.get(key);
  if (cached) return cached;
  const scale = lit ? 1 : MAP_SCALE;
  const columns = Math.max(1, Math.round(width * scale));
  const rows = Math.max(1, Math.round(height * scale));
  const displacement = canvasImage(columns, rows);
  const normals = lit ? canvasImage(columns, rows) : null;
  if (!displacement || (lit && !normals)) return null;
  // 贴边的一侧把圆角矩形向外延长，延长到边缘带和圆角都落在画面外，这一侧就是平的。
  const extend = bezel + radius + 1;
  const top = edges.top ? extend : 0;
  const left = edges.left ? extend : 0;
  const halfWidth = (width + left + (edges.right ? extend : 0)) / 2;
  const halfHeight = (height + top + (edges.bottom ? extend : 0)) / 2;
  const corner = Math.min(radius, halfWidth, halfHeight);
  // 弯折方向按一个至少和边缘带一样圆的角来算：圆角比边缘带小时，四角内侧的方向会沿对角线突然从横转竖，
  // 留下一道楔形接缝；按大圆角算，方向在角上连续转过去。深度仍按真实圆角，外圈贴合元素轮廓。
  const round = Math.min(Math.max(radius, bezel), halfWidth, halfHeight);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const px = ((x + 0.5) * width) / columns + left - halfWidth;
      const py = ((y + 0.5) * height) / rows + top - halfHeight;
      const qx = Math.abs(px) - (halfWidth - corner);
      const qy = Math.abs(py) - (halfHeight - corner);
      const depth = qx > 0 && qy > 0 ? corner - Math.hypot(qx, qy) : corner - Math.max(qx, qy);
      const rx = Math.abs(px) - (halfWidth - round);
      const ry = Math.abs(py) - (halfHeight - round);
      let nx = 0;
      let ny = 0;
      if (rx > 0 && ry > 0) {
        const length = Math.hypot(rx, ry);
        nx = (rx / length) * Math.sign(px);
        ny = (ry / length) * Math.sign(py);
      } else if (rx > ry) {
        nx = Math.sign(px);
      } else {
        ny = Math.sign(py);
      }
      // edge：边缘带最外为 1、内侧为 0。
      const edge = depth >= 0 && depth < bezel ? 1 - depth / bezel : 0;
      const offset = (y * columns + x) * 4;
      // 边缘像凸透镜的侧壁：越靠外，取样越深入内侧，画面被压缩并翻转进这一圈。
      // 位移必须明显大于带宽，否则同一小段画面会被放大、抹成条纹。
      const bend = edge ** BEND_EXPONENT;
      displacement.image.data[offset] = 128 - nx * bend * 127;
      displacement.image.data[offset + 1] = 128 - ny * bend * 127;
      displacement.image.data[offset + 2] = smoothstep(0, 0.4, edge) * 255;
      displacement.image.data[offset + 3] = 255;
      if (!normals) continue;
      const tilt = MAX_TILT * edge ** 3;
      normals.image.data[offset] = ((nx * Math.sin(tilt) + 1) / 2) * 255;
      normals.image.data[offset + 1] = ((ny * Math.sin(tilt) + 1) / 2) * 255;
      normals.image.data[offset + 2] = Math.cos(tilt) * 255;
      normals.image.data[offset + 3] = 255;
    }
  }
  displacement.context.putImageData(displacement.image, 0, 0);
  normals?.context.putImageData(normals.image, 0, 0);
  const maps = { map: displacement.canvas.toDataURL(), normals: normals?.canvas.toDataURL() ?? '' };
  if (mapCache.size >= MAP_CACHE_LIMIT) mapCache.delete(mapCache.keys().next().value!);
  mapCache.set(key, maps);
  return maps;
}

function mapKey(width: number, height: number, radius: number, bezel: number, edges: Edges) {
  const flush = (['top', 'right', 'bottom', 'left'] as const).map((side) => (edges[side] ? side[0] : '')).join('');
  return `${width}x${height}r${radius}b${bezel}${flush ? `f${flush}` : ''}`;
}

const FLOATING: Edges = { top: false, right: false, bottom: false, left: false };

/** 哪些边贴着所在桌面（没有桌面时是视口）的边缘：这些边连着屏幕外面，不是玻璃的边。 */
function flushEdges(element: HTMLElement, view: Window): Edges {
  const rect = element.getBoundingClientRect();
  const desktop = element.closest('.ds-desktop')?.getBoundingClientRect();
  const frames = [{ top: 0, left: 0, right: view.innerWidth, bottom: view.innerHeight }, ...(desktop ? [desktop] : [])];
  const near = (side: keyof Edges, outward: 1 | -1) =>
    frames.some((frame) => (rect[side] - frame[side]) * outward >= -FLUSH_TOLERANCE);
  return { top: near('top', -1), right: near('right', 1), bottom: near('bottom', 1), left: near('left', -1) };
}

/** 所有滤镜放在同一个隐藏的 svg 里，挂在 body 下；url(#id) 在整个文档内查找。 */
function definitionsFor(doc: Document) {
  let svg = definitions.get(doc);
  if (!svg) {
    svg = doc.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.style.pointerEvents = 'none';
    definitions.set(doc, svg);
  }
  if (!svg.isConnected) doc.body.append(svg);
  return svg;
}

function primitive(doc: Document, tag: string, attributes: Record<string, string | number>, children: Element[] = []) {
  const element = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  element.append(...children);
  return element;
}

/**
 * 在元素上运行一套折射滤镜：按尺寸生成图、跟踪鼠标、更新高光与光晕，直到 destroy。
 * 鼠标移动只改滤镜属性，不触发 React 渲染；只有滤镜首次可用或材质的 backdrop 变化时回调 onLook。
 */
function runRefraction(element: HTMLElement, id: string, settings: Settings, onLook: (look: Look | null) => void) {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  const surface = readSurface(element, settings.blur);
  if (!surface || !view) {
    onLook(null);
    return () => undefined;
  }
  const filter = primitive(doc, 'filter', {
    id,
    x: 0,
    y: 0,
    filterUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  });
  const images: Element[] = [];
  let keyDot: Element | undefined;
  let fillDot: Element | undefined;
  let spot: Element | undefined;
  let spotMask: Element | undefined;
  let glowNodes: Element[] = [];
  let width = 0;
  let height = 0;
  let built = '';
  let settle = 0;
  let pointer: Point | null = null;
  let target: Point | null = null;
  let presence = 0;
  let goal = 0;
  let frame = 0;
  let last = 0;

  const screen = (light: string, base: string, amount: number, result?: string) =>
    primitive(doc, 'feComposite', {
      in: light,
      in2: base,
      operator: 'arithmetic',
      k1: -amount,
      k2: amount,
      k3: 1,
      ...(result ? { result } : {}),
    });
  const sharpen = (input: string, exponent: number, result: string) =>
    primitive(
      doc,
      'feComponentTransfer',
      { in: input, result },
      ['feFuncR', 'feFuncG', 'feFuncB'].map((tag) => primitive(doc, tag, { type: 'gamma', exponent })),
    );

  /**
   * 鼠标移入时集中附近的边缘高光，其余边缘保留微弱反光。
   */
  const spotNodes = () => {
    spot = undefined;
    spotMask = undefined;
    const href = settings.pointer ? spotImage() : '';
    if (!href) return [];
    spot = primitive(doc, 'feImage', {
      href,
      x: -SPOT_RADIUS * 4,
      y: -SPOT_RADIUS * 4,
      width: SPOT_RADIUS * 2,
      height: SPOT_RADIUS * 2,
      preserveAspectRatio: 'none',
      result: 'spot',
    });
    spotMask = primitive(doc, 'feComposite', {
      in: 'shine',
      in2: 'spot',
      operator: 'arithmetic',
      k1: 0,
      k2: 1,
      result: 'shineNear',
    });
    return [spot, spotMask];
  };

  /** 关掉高光和指针光效时只保留弯折：每道工序都要一次离屏渲染，动态壁纸下逐帧重算。 */
  const lit = settings.highlight > 0 || settings.pointer;

  /** 边缘按短边收窄时，位移与色散同比缩小，窄条不会被扭得太厉害。 */
  const build = (maps: Maps, bezelScale: number) => {
    const strength = settings.strength * bezelScale;
    const dispersion = settings.dispersion * bezelScale;
    const image = (href: string, result: string) => {
      const node = primitive(doc, 'feImage', { href, x: 0, y: 0, width, height, preserveAspectRatio: 'none', result });
      images.push(node);
      return node;
    };
    const bend = (scale: number, result: string) =>
      primitive(doc, 'feDisplacementMap', {
        in: 'SourceGraphic',
        in2: 'map',
        scale: scale * 2,
        xChannelSelector: 'R',
        yChannelSelector: 'G',
        result,
      });
    const only = (input: string, values: string, result: string) =>
      primitive(doc, 'feColorMatrix', { in: input, type: 'matrix', values, result });
    const sum = (a: string, b: string, result: string) =>
      primitive(doc, 'feComposite', { in: a, in2: b, operator: 'arithmetic', k2: 1, k3: 1, result });
    images.length = 0;
    // 从模糊后的背景生成连续亮度遮罩。亮底深字只补暗部，暗底浅字只压亮部。
    // 所有计算都留在滤镜内，视频和滚动内容不需要逐帧读取像素。
    const light = surface.contrast === 'light';
    const adaptive = light || surface.contrast === 'dark';
    const base = surface.tint ? 'merged' : 'glass';
    const correction = adaptive ? [
      only('blurred', light
        ? '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -0.2126 -0.7152 -0.0722 0 1'
        : '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.2126 0.7152 0.0722 0 0', 'luma'),
      primitive(doc, 'feComponentTransfer', { in: 'luma', result: 'veil' }, [
        primitive(doc, 'feFuncA', {
          type: 'table',
          tableValues: light ? '0 0 0 0.06 0.2 0.34 0.44 0.52 0.58' : '0 0 0.03 0.18 0.36 0.47 0.55 0.61 0.65',
        }),
      ]),
      primitive(doc, 'feComposite', { in: 'veil', in2: 'scene', operator: 'over', result: base }),
    ] : [];
    const tint = surface.tint
      ? [
          primitive(doc, 'feFlood', {
            style: settings.instant ? '' : 'transition: flood-color 140ms ease-out',
            'flood-color': surface.tint,
            result: 'tint',
          }),
          primitive(doc, 'feComposite', { in: 'tint', in2: 'merged', operator: 'over', result: 'glass' }),
        ]
      : [];
    const bent =
      dispersion > 0
        ? [
            bend(strength + dispersion, 'bentRed'),
            only('bentRed', CHANNEL.red, 'red'),
            bend(strength, 'bentGreen'),
            only('bentGreen', CHANNEL.green, 'green'),
            bend(Math.max(strength - dispersion, 0), 'bentBlue'),
            only('bentBlue', CHANNEL.blue, 'blue'),
            sum('red', 'green', 'redGreen'),
            sum('redGreen', 'blue', 'bent'),
          ]
        : [bend(strength, 'bent')];
    keyDot = undefined;
    fillDot = undefined;
    glowNodes = [];
    filter.replaceChildren(
      image(maps.map, 'map'),
      // 中间：模糊。
      primitive(doc, 'feGaussianBlur', {
        in: 'SourceGraphic',
        stdDeviation: surface.blur,
        edgeMode: 'duplicate',
        result: 'blurred',
      }),
      // 边缘：弯折画面按边缘权重盖在中间上，再一起铺底色。
      ...bent,
      // 位移图只有 8 位精度，且按像素取样；弯折后轻轻抹平，去掉圆角处的彩色噪点。
      primitive(doc, 'feGaussianBlur', { in: 'bent', stdDeviation: rimBlur(surface.blur), edgeMode: 'duplicate', result: 'bentSmooth' }),
      only('map', RING, 'ring'),
      primitive(doc, 'feComposite', { in: 'bentSmooth', in2: 'ring', operator: 'in', result: 'rim' }),
      primitive(doc, 'feMerge', { result: adaptive ? 'scene' : base }, [
        primitive(doc, 'feMergeNode', { in: 'blurred' }),
        primitive(doc, 'feMergeNode', { in: 'rim' }),
      ]),
      ...correction,
      ...tint,
    );
    if (!lit) return;
    // 高光：法线 · 半角向量取幂得到细高光带，主光与对侧补光相加后滤色叠加。
    keyDot = only('normals', shineMatrix(RESTING_LIGHT), 'keyDot');
    fillDot = only('normals', shineMatrix({ x: -RESTING_LIGHT.x, y: -RESTING_LIGHT.y }), 'fillDot');
    filter.append(
      image(maps.normals, 'normals'),
      keyDot,
      sharpen('keyDot', SHINE_EXPONENT, 'key'),
      fillDot,
      sharpen('fillDot', SHINE_EXPONENT, 'fill'),
      primitive(doc, 'feComposite', {
        in: 'key',
        in2: 'fill',
        operator: 'arithmetic',
        k2: 1,
        k3: FILL_WEIGHT,
        result: 'shineRaw',
      }),
      only('shineRaw', LUMA_ALPHA, 'shine'),
      ...spotNodes(),
      // 保留细亮边，并向内散开柔光。只模糊反光，避免再次模糊背景和文字。
      primitive(doc, 'feGaussianBlur', {
        in: 'shine',
        stdDeviation: 1.6,
        edgeMode: 'duplicate',
        result: 'diffuse',
      }),
      screen('diffuse', 'glass', settings.highlight * 0.52, 'ambient'),
      screen(spot ? 'shineNear' : 'shine', 'ambient', settings.highlight, 'lit'),
    );
    paint();
  };

  const resize = (nextWidth: number, nextHeight: number) => {
    width = nextWidth;
    height = nextHeight;
    filter.setAttribute('width', String(width));
    filter.setAttribute('height', String(height));
    images.forEach((node) => {
      node.setAttribute('width', String(width));
      node.setAttribute('height', String(height));
    });
  };

  const refresh = () => {
    settle = 0;
    if (!width || !height) return;
    const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
    const bezel = Math.round(Math.max(MIN_BEZEL, Math.min(settings.bezel, Math.min(width, height) * BEZEL_SHARE)));
    const edges = settings.attached ? flushEdges(element, view) : FLOATING;
    const key = mapKey(width, height, radius, bezel, edges);
    if (key === built) return;
    const maps = refractionMaps(width, height, radius, bezel, edges, lit);
    if (!maps) return;
    const first = !built;
    built = key;
    build(maps, settings.bezel > 0 ? bezel / settings.bezel : 0);
    if (first) {
      definitionsFor(doc).append(filter);
      const backdrop = `url(#${id}) ${surface.tone}`.trim();
      onLook({ backdrop, transparent: surface.tint !== null });
    }
  };

  /**
   * 鼠标所在的方向：从表面的「中轴」（四边各向内收短边一半后剩下的线段或点）上离鼠标最近的点指向鼠标。
   * 宽条上鼠标在上半部就照上沿、靠近角就照那个角，不会因为鼠标经过中心附近而突然翻转。
   */
  const towardPointer = (point: Point) => {
    const inset = Math.min(width, height) / 2;
    const x = Math.min(Math.max(point.x, inset), width - inset);
    const y = Math.min(Math.max(point.y, inset), height - inset);
    const fromCenter = normalize({ x: point.x - width / 2, y: point.y - height / 2 }, RESTING_LIGHT);
    return normalize({ x: point.x - x, y: point.y - y }, fromCenter);
  };

  /** 光源方向：从左上按移入程度转向鼠标；补光在对侧。 */
  const paint = () => {
    if (!keyDot || !fillDot) return;
    const toward = pointer ? towardPointer(pointer) : RESTING_LIGHT;
    const light = normalize(
      {
        x: RESTING_LIGHT.x + (toward.x - RESTING_LIGHT.x) * presence,
        y: RESTING_LIGHT.y + (toward.y - RESTING_LIGHT.y) * presence,
      },
      toward,
    );
    keyDot.setAttribute('values', shineMatrix(light));
    fillDot.setAttribute('values', shineMatrix({ x: -light.x, y: -light.y }));
    if (spot && spotMask) {
      const near = pointer ? presence * 0.72 : 0;
      spot.setAttribute('x', ((pointer?.x ?? -SPOT_RADIUS * 3) - SPOT_RADIUS).toFixed(1));
      spot.setAttribute('y', ((pointer?.y ?? -SPOT_RADIUS * 3) - SPOT_RADIUS).toFixed(1));
      spotMask.setAttribute('k1', String(near));
      spotMask.setAttribute('k2', String(1 - near));
    }
    const rainbow = settings.glow > 0 && presence > 0 && pointer ? rainbowImage() : '';
    if (!rainbow || !pointer) {
      glowNodes.forEach((node) => node.remove());
      glowNodes = [];
      return;
    }
    if (!glowNodes.length) {
      glowNodes = [
        primitive(doc, 'feImage', {
          href: rainbow,
          width: RAINBOW_RADIUS * 2,
          height: RAINBOW_RADIUS * 2,
          preserveAspectRatio: 'none',
          result: 'rainbowRaw',
        }),
        primitive(doc, 'feColorMatrix', { in: 'rainbowRaw', type: 'hueRotate', values: 0, result: 'rainbow' }),
        screen('rainbow', 'lit', 0),
      ];
      filter.append(...glowNodes);
    }
    const [halo, hue, blend] = glowNodes as [Element, Element, Element];
    halo.setAttribute('x', (pointer.x - RAINBOW_RADIUS).toFixed(1));
    halo.setAttribute('y', (pointer.y - RAINBOW_RADIUS).toFixed(1));
    // 彩虹的色相随鼠标在表面上的位置旋转，从左上划到右下正好转一圈。
    hue.setAttribute('values', (((pointer.x / width + pointer.y / height) * 180) % 360).toFixed(1));
    const amount = settings.glow * presence;
    blend.setAttribute('k1', String(-amount));
    blend.setAttribute('k2', String(amount));
  };

  const step = (time: number) => {
    const delta = last ? time - last : 16;
    last = time;
    presence =
      goal > presence ? Math.min(goal, presence + delta / FADE_MS) : Math.max(goal, presence - delta / FADE_MS);
    if (target && pointer) {
      const follow = 1 - Math.exp(-delta / 52);
      pointer.x += (target.x - pointer.x) * follow;
      pointer.y += (target.y - pointer.y) * follow;
      if (Math.hypot(target.x - pointer.x, target.y - pointer.y) < 0.25) {
        pointer = target;
        target = null;
      }
    }
    paint();
    frame = presence === goal && !target ? 0 : view.requestAnimationFrame(step);
    if (!frame) last = 0;
  };
  const fade = (to: number) => {
    goal = to;
    if (settings.instant) {
      presence = to;
      paint();
    } else if (!frame && presence !== goal) frame = view.requestAnimationFrame(step);
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (
      passive &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    ) {
      if (goal !== 0) fade(0);
      return;
    }
    // 换算到元素自身坐标，倾斜、缩放等变换不影响光晕位置。
    target = {
      x: ((event.clientX - rect.left) / rect.width) * element.offsetWidth,
      y: ((event.clientY - rect.top) / rect.height) * element.offsetHeight,
    };
    if (!pointer || !presence) pointer = { ...target };
    if (goal !== 1) fade(1);
    if (!frame) frame = view.requestAnimationFrame(step);
  };
  const leave = () => fade(0);

  // ResizeObserver 自己按帧合并回调，不再套 requestAnimationFrame：页面不在前台时它会暂停，滤镜就一直生成不出来。
  const observer = new ResizeObserver(() => {
    const nextWidth = element.offsetWidth;
    const nextHeight = element.offsetHeight;
    if (nextWidth === width && nextHeight === height) return;
    resize(nextWidth, nextHeight);
    if (!built) return refresh();
    view.clearTimeout(settle);
    settle = view.setTimeout(refresh, RESIZE_SETTLE_MS);
  });
  // 有尺寸就立刻建好，材质切换时滤镜不会空一帧。
  resize(element.offsetWidth, element.offsetHeight);
  refresh();
  observer.observe(element);
  // 透明度与模糊变化只更新对应图层，复用折射贴图和当前指针光晕。
  const desktop = element.closest('.ds-desktop');
  const surfaceObserver = new MutationObserver(() => {
    const next = readSurface(element, settings.blur);
    if (!next) return;
    if (surface.tint && next.tint && next.tint !== surface.tint) {
      surface.tint = next.tint;
      filter.querySelector('[result="tint"]')?.setAttribute('flood-color', next.tint);
    }
    if (next.blur !== surface.blur) {
      surface.blur = next.blur;
      filter.querySelector('[result="blurred"]')?.setAttribute('stdDeviation', String(next.blur));
      filter.querySelector('[result="bentSmooth"]')?.setAttribute('stdDeviation', String(rimBlur(next.blur)));
    }
  });
  if (desktop) surfaceObserver.observe(desktop, { attributes: true, attributeFilter: ['data-glass-clarity'] });
  // 背景纹理较多时 useGlassInk 会标记 data-glass-busy，中间的柔化跟着加重。
  surfaceObserver.observe(element, { attributes: true, attributeFilter: ['data-glass-busy'] });
  // Windows 任务栏这类 pointer-events: none 的表面只有图标接收鼠标，在元素上监听时光效会在图标之间忽有忽无；
  // 改为在页面上跟踪鼠标，按元素范围判断是否在上面。
  const passive = getComputedStyle(element).pointerEvents === 'none';
  const tracker: EventTarget = passive ? view : element;
  const exit: EventTarget = passive ? doc.documentElement : element;
  if (settings.pointer) {
    tracker.addEventListener('pointermove', move as EventListener, { passive: true });
    exit.addEventListener('pointerleave', leave);
  }
  return () => {
    observer.disconnect();
    surfaceObserver.disconnect();
    view.clearTimeout(settle);
    view.cancelAnimationFrame(frame);
    tracker.removeEventListener('pointermove', move as EventListener);
    exit.removeEventListener('pointerleave', leave);
    filter.remove();
  };
}

/** 两个 hook 共用：判断是否启用，并把选项整理成滤镜设置与重建依据。 */
function useRefractionSetup(options: GlassRefractionOptions) {
  const desktop = useDesktop();
  const effects = useVisualEffectsPreferences();
  const [supported] = useState(supportsGlassRefraction);
  const reduced = effects.forcedColors || effects.increasedContrast || effects.reducedTransparency;
  const active = supported && options.enabled === true && !reduced;
  const id = `ds-refraction-${useId().replace(/[^\w-]/g, '')}`;
  const settings: Settings = {
    pointer: !effects.reducedMotion && (options.pointer ?? false),
    attached: options.attached ?? true,
    strength: options.strength ?? DEFAULTS.strength,
    bezel: options.bezel ?? DEFAULTS.bezel,
    dispersion: options.dispersion ?? DEFAULTS.dispersion,
    blur: options.blur,
    highlight: options.highlight ?? DEFAULTS.highlight,
    glow: options.glow ?? DEFAULTS.glow,
    instant: effects.reducedMotion,
  };
  // 材质、Dock 样式、亮暗或任一设置变化时重建滤镜。
  const key = [
    desktop.glassMaterial,
    desktop.dockStyle,
    desktop.dark ?? '',
    options.materialKey ?? '',
    ...Object.values(settings),
  ].join('|');
  return { supported, reduced, active, id, settings, key };
}

interface Running {
  element: HTMLElement;
  key: string;
  stop: () => void;
}

/**
 * 在元素上保持一套滤镜：每次渲染后核对一次元素与设置，元素晚于组件出现、被替换（弹层打开、卡片切换布局）
 * 或设置变化时重建，卸载时清理。start 返回停止函数。
 */
function useRefractionLifecycle(
  target: RefObject<HTMLElement | null>,
  active: boolean,
  key: string,
  start: (element: HTMLElement) => () => void,
) {
  const running = useRef<Running | null>(null);
  useEffect(() => {
    const element = active ? target.current : null;
    const current = running.current;
    if (current?.element === element && current?.key === key) return;
    current?.stop();
    running.current = element ? { element, key, stop: start(element) } : null;
  });
  useEffect(
    () => () => {
      running.current?.stop();
      running.current = null;
    },
    [],
  );
}

/**
 * 给玻璃表面加折射：返回合并到元素上的内联样式。尺寸变化时重建滤镜；倾斜等变换不影响，滤镜在元素自身坐标里计算。
 * 材质随所在 Desktop 的玻璃特效、Dock 样式与亮暗主题自动重读。
 */
export function useGlassRefraction(
  target: RefObject<HTMLElement | null>,
  options: GlassRefractionOptions = {},
): GlassRefraction {
  const { supported, reduced, active, id, settings, key } = useRefractionSetup(options);
  const [look, setLook] = useState<Look | null>(null);
  const update = useCallback(
    (next: Look | null) =>
      setLook((current) =>
        current?.backdrop === next?.backdrop && current?.transparent === next?.transparent ? current : next,
      ),
    [],
  );
  useRefractionLifecycle(target, active, key, (element) => {
    const stop = runRefraction(element, id, settings, update);
    // 停下时清掉样式：元素再次出现、滤镜还没建好之前先显示 CSS 玻璃，不引用不存在的滤镜。
    return () => {
      stop();
      update(null);
    };
  });
  const style =
    active && look
      ? {
          backdropFilter: look.backdrop,
          WebkitBackdropFilter: look.backdrop,
          ...(look.transparent ? { background: 'transparent' } : {}),
        }
      : undefined;
  return { supported, reduced, active, style };
}

/**
 * 给容器里所有匹配 selector 的玻璃表面加折射，例如任务看板的列表与工具栏；增删元素时自动接上或卸下。
 * 样式直接写到元素上，只用于 style 不由 React 管理背景与 backdrop-filter 的元素。
 */
export function useGlassRefractionWithin(
  container: RefObject<HTMLElement | null>,
  selector: string,
  options: GlassRefractionOptions = {},
) {
  const { active, id, settings, key } = useRefractionSetup(options);
  useRefractionLifecycle(container, active, `${key}|${selector}`, (root) => {
    const running = new Map<HTMLElement, () => void>();
    let serial = 0;
    const attach = (element: HTMLElement) => {
      const before = ['backdrop-filter', '-webkit-backdrop-filter', 'background'].map(
        (name) => [name, element.style.getPropertyValue(name)] as const,
      );
      serial += 1;
      const stop = runRefraction(element, `${id}-${serial}`, settings, (look) => {
        if (!look) return;
        element.style.setProperty('backdrop-filter', look.backdrop);
        element.style.setProperty('-webkit-backdrop-filter', look.backdrop);
        if (look.transparent) element.style.setProperty('background', 'transparent');
      });
      running.set(element, () => {
        stop();
        before.forEach(([name, value]) => element.style.setProperty(name, value));
      });
    };
    const sync = () => {
      const found = new Set(root.querySelectorAll<HTMLElement>(selector));
      running.forEach((stop, element) => {
        if (found.has(element)) return;
        stop();
        running.delete(element);
      });
      found.forEach((element) => {
        if (!running.has(element)) attach(element);
      });
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      running.forEach((stop) => stop());
      running.clear();
    };
  });
}

/** 把折射样式合并进组件原有的 style。 */
export function withRefraction(style: CSSProperties | undefined, refraction: GlassRefraction) {
  return refraction.style ? { ...style, ...refraction.style } : style;
}
