interface UserAgentBrands {
  brands?: readonly { brand: string }[];
}

let supportCache: boolean | undefined;

/**
 * 浏览器是否会渲染折射。CSS.supports 只说明能解析 backdrop-filter 里的 url()，不说明会渲染，所以再按内核判断：
 * 优先识别 userAgentData 里的 Chromium 品牌，但部分 Electron / 编辑器内置 WebView 会返回空 brands 或自定义品牌，
 * 此时继续检查 UA 里的 Chrome / Chromium / HeadlessChrome（iOS 上的 Chrome/Edge 是 WebKit，UA 为 CriOS/EdgiOS，不匹配；
 * 同时排除旧版 EdgeHTML 的 Edge/）。
 */
export function supportsGlassRefraction() {
  if (supportCache !== undefined) return supportCache;
  if (typeof navigator === 'undefined' || typeof CSS === 'undefined' || typeof CSS.supports !== 'function')
    return (supportCache = false);
  if (
    !CSS.supports('backdrop-filter', 'url(#refraction)') &&
    !CSS.supports('-webkit-backdrop-filter', 'url(#refraction)')
  )
    return (supportCache = false);
  const data = (navigator as Navigator & { userAgentData?: UserAgentBrands }).userAgentData;
  const chromiumBrand = data?.brands?.some(
    (item) => item.brand === 'Chromium' || item.brand === 'Google Chrome' || item.brand === 'Microsoft Edge',
  );
  const ua = navigator.userAgent ?? '';
  const chromiumUA = /\b(?:Chrome|Chromium|HeadlessChrome)\/\d/.test(ua) && !/\bEdge\/\d/.test(ua);
  supportCache = Boolean(chromiumBrand || chromiumUA);
  return supportCache;
}

/** 从 backdrop-filter 里去掉 blur()，其余滤镜原样保留；参数可能是 calc()，按括号配对截取。 */
export function withoutBlur(value: string) {
  let rest = value;
  for (let start = rest.search(/\bblur\(/); start >= 0; start = rest.search(/\bblur\(/)) {
    let end = start + 5;
    for (let depth = 1; depth && end < rest.length; end += 1) depth += rest[end] === '(' ? 1 : rest[end] === ')' ? -1 : 0;
    rest = rest.slice(0, start) + rest.slice(end);
  }
  return rest.trim();
}
