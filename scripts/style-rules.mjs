// 样式硬性规则：字号档位、圆角令牌、色值令牌与禁用 !important。
// 组件库与使用方（以子模块引用 desk-ui 的工作区）共用这一份实现；白名单与扫描范围由各自的 check-quality.mjs 决定。
// 规则说明与正反例见 CONTRIBUTING「样式硬性规则」。

/** 正文字号档位（px）。 */
export const FONT_TIERS = [12, 13, 14, 16, 18, 20, 24, 28];
/** 展示数字档位（px）：时钟、头像首字等大号数字，不用于普通文字。 */
export const DISPLAY_FONT_TIERS = [32, 36];
export const MIN_FONT_SIZE = 12;
/** 圆角令牌：xs 4 / sm 7 / md 9 / lg 12（同 --radius）/ xl 16 / xxl 20，均随皮肤的圆角比例缩放。 */
export const RADIUS_TOKENS = [
  '--ds-radius-xs',
  '--ds-radius-sm',
  '--ds-radius-md',
  '--ds-radius-lg',
  '--ds-radius-xl',
  '--ds-radius-xxl',
  '--radius',
];

const FONT_ALLOWED = new Set([...FONT_TIERS, ...DISPLAY_FONT_TIERS]);
const tierText = `${FONT_TIERS.join(' / ')}px（展示数字另可用 ${DISPLAY_FONT_TIERS.join(' / ')}px）`;
const GLOBAL_KEYWORDS = /^(inherit|initial|unset|revert|revert-layer)$/;
const RADIUS_TOKEN_REF = new RegExp(`var\\(\\s*(${RADIUS_TOKENS.join('|')})\\s*[,)]`);
const COLOR_FUNCTION = /(?<![\w-])(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[\d.]/i;
const HEX = /#[\da-f]{3,8}\b/i;
const NAMED_COLORS = [
  'white',
  'black',
  'red',
  'green',
  'blue',
  'gray',
  'grey',
  'orange',
  'yellow',
  'purple',
  'pink',
  'silver',
  'navy',
  'teal',
  'maroon',
  'olive',
  'lime',
  'aqua',
  'cyan',
  'magenta',
  'fuchsia',
  'brown',
  'gold',
  'indigo',
  'violet',
];
const NAMED_COLOR = new RegExp(`(?<![\\w-])(${NAMED_COLORS.join('|')})(?![\\w-])`, 'i');
// 遮罩只取透明度，黑 / 白在这里表示“保留 / 去除”，不是界面颜色。
const MASK_PROPERTY = /^(-webkit-)?mask(-image|-border.*)?$/;

/** 用空格替换注释，保留换行，使行号不变。 */
function blankComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
}

/** 按顶层逗号 / 空白拆分（括号内不拆）。 */
function splitTopLevel(value, separators) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth === 0 && separators.includes(char)) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

/** 解析 `var(--name, fallback)`，返回回退值；没有回退值时返回 undefined。 */
function varFallback(part) {
  const inner = part.slice(part.indexOf('(') + 1, part.lastIndexOf(')'));
  const comma = splitTopLevel(inner, ',');
  return comma.length > 1 ? inner.slice(inner.indexOf(',') + 1).trim() : undefined;
}

/** 逐条取出声明：{ property, value, line, important }。支持嵌套块、字符串与括号中的分号。 */
export function declarations(text) {
  const source = blankComments(text);
  const result = [];
  let buffer = '';
  let bufferLine = 1;
  let line = 1;
  let depth = 0;
  let quote = '';
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (char === '\n') line += 1;
    if (quote) {
      buffer += char;
      if (char === quote && source[index - 1] !== '\\') quote = '';
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      buffer += char;
      continue;
    }
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth === 0 && (char === '{' || char === ';' || char === '}')) {
      const segment = buffer.trim();
      if (char !== '{' && segment && !segment.startsWith('@')) {
        const colon = segment.indexOf(':');
        const property = colon > 0 ? segment.slice(0, colon).trim() : '';
        if (/^(--)?-?[a-z][\w-]*$/i.test(property)) {
          let value = segment.slice(colon + 1).trim();
          const important = /!\s*important\s*$/i.test(value);
          if (important) value = value.replace(/!\s*important\s*$/i, '').trim();
          result.push({ property: property.toLowerCase(), value, line: bufferLine, important });
        }
      }
      buffer = '';
      continue;
    }
    if (!buffer.trim() && /\S/.test(char)) bufferLine = line;
    buffer += char;
  }
  return result;
}

function fontSizeProblem(value) {
  const plain = value.trim();
  if (GLOBAL_KEYWORDS.test(plain)) return undefined;
  if (/^(xx-small|x-small|small|smaller|medium|large|larger|x-large|xx-large|xxx-large)$/i.test(plain)) {
    return `字号不用关键字 ${plain}，改用 ${tierText}`;
  }
  const px = plain.match(/^(\d+(?:\.\d+)?)px$/i);
  if (px) {
    const size = Number(px[1]);
    if (size < MIN_FONT_SIZE) return `字号 ${plain} 小于 ${MIN_FONT_SIZE}px；补充说明改用 HelpTip，状态信息用 12px`;
    return FONT_ALLOWED.has(size) ? undefined : `字号 ${plain} 不在档位内，改用 ${tierText}`;
  }
  if (/^\d+(?:\.\d+)?(em|rem|%|ex|ch|vw|vh|cqw|cqh)$/i.test(plain)) {
    return `字号不用相对单位 ${plain}（可能低于 ${MIN_FONT_SIZE}px），改用 ${tierText} 或 inherit`;
  }
  if (/^var\(/i.test(plain)) {
    const fallback = varFallback(plain);
    return fallback ? fontSizeProblem(fallback) : undefined;
  }
  if (/^(calc|clamp|min|max)\(/i.test(plain)) {
    const tooSmall = [...plain.matchAll(/(?<![\w.-])(\d+(?:\.\d+)?)px/gi)].find(
      (match) => Number(match[1]) < MIN_FONT_SIZE,
    );
    return tooSmall ? `字号表达式含 ${tooSmall[0]}，下限不得小于 ${MIN_FONT_SIZE}px` : undefined;
  }
  return `无法识别的字号 ${plain}，改用 ${tierText}`;
}

/** `font` 简写里的字号：数字 + 单位，且不跟在 `/`（行高）之后。 */
function fontShorthandProblem(value) {
  if (GLOBAL_KEYWORDS.test(value.trim()) || /^var\(/i.test(value.trim())) return undefined;
  const size = value.match(/(?:^|\s)(\d+(?:\.\d+)?(?:px|em|rem|%))(?=\s|\/|$)/i);
  return size ? fontSizeProblem(size[1]) : undefined;
}

function radiusPartAllowed(part) {
  if (GLOBAL_KEYWORDS.test(part) || /^0(px)?$/.test(part) || /^\d+(\.\d+)?%$/.test(part) || part === '999px')
    return true;
  if (/^var\(/i.test(part)) {
    const fallback = varFallback(part);
    return fallback === undefined || splitTopLevel(fallback, ' /').every(radiusPartAllowed);
  }
  if (/^(calc|min|max|clamp)\(/i.test(part)) return RADIUS_TOKEN_REF.test(part);
  return false;
}

function radiusProblem(value) {
  const parts = splitTopLevel(value, ' /');
  return parts.every(radiusPartAllowed)
    ? undefined
    : `圆角 ${value} 应引用令牌 ${RADIUS_TOKENS.map((name) => `var(${name})`).join(' / ')}；胶囊用 999px，圆形用 50%`;
}

function colorProblem(property, value) {
  const bare = value.replace(/url\([^)]*\)/gi, '').replace(/(["'])(?:(?!\1).)*\1/g, '');
  if (HEX.test(bare)) return '色值应引用 tokens.css 中的语义令牌';
  if (COLOR_FUNCTION.test(bare)) {
    return '不写死 rgb() / hsl() 颜色：引用令牌，透明度用 color-mix(in srgb, var(--令牌) N%, transparent)';
  }
  if (!MASK_PROPERTY.test(property) && NAMED_COLOR.test(bare.replace(/var\([^)]*\)/gi, ''))) {
    return `不写颜色名 ${bare.match(NAMED_COLOR)[0]}，引用令牌（黑 / 白分别用 var(--ds-shade) / var(--ds-highlight)）`;
  }
  return undefined;
}

const RADIUS_PROPERTY = /^border(-(top|bottom|start|end)-(left|right|start|end))?-radius$/;

/**
 * 检查一份样式表，返回 [{ line, message }]。
 * options.colors=false 时跳过色值规则（登记过的壁纸 / 插画素材文件）。
 */
export function checkStyleSheet(text, { colors = true } = {}) {
  const problems = [];
  let previous = '';
  for (const { property, value, line, important } of declarations(text)) {
    const report = (message) => message && problems.push({ line, message });
    // 压缩样式时同一属性只留最后一种写法，带前缀的放在后面会让 Chrome 失去模糊。
    if (property === '-webkit-backdrop-filter' && previous === 'backdrop-filter')
      report('-webkit-backdrop-filter 应写在 backdrop-filter 前面，否则打包后标准写法会被删掉');
    previous = property;
    if (important) report('禁止 !important：收窄选择器作用域、调整规则顺序或改用组件属性 / 令牌');
    const custom = property.startsWith('--');
    if (property === 'font-size' || (custom && /font-size$/.test(property))) report(fontSizeProblem(value));
    if (property === 'font') report(fontShorthandProblem(value));
    if (RADIUS_PROPERTY.test(property) || (custom && /radius$/.test(property))) report(radiusProblem(value));
    if (colors) report(colorProblem(property, value));
  }
  return problems;
}

// 数字按 px 计；字符串按样式表规则检查（含相对单位与关键字），模板插值的值无法静态判断，跳过。
const CODE_FONT_SIZE = /\bfontSize\s*:\s*(?:(\d+(?:\.\d+)?)|(['"`])([^'"`]+)\2)(?=\s*[,}])/;
const CODE_RADIUS = /\bborderRadius\s*:\s*(['"`]?)([^'"`,}]+)\1(?=\s*[,}])/;
// 引号后紧跟十六进制色值，或字符串里写 rgb() / hsl()；`'#todo'` 这类选择器不算。
const CODE_COLOR = /['"`]#[\da-f]{3,8}\b|['"`][^'"`]*?(?<![\w-])(rgba?|hsla?)\(\s*[\d.]/i;

/** 去掉整行注释与行尾注释，避免把说明文字当成代码。 */
function codeOnly(line) {
  return /^\s*(\/\/|\/\*|\*)/.test(line) ? '' : line.replace(/\/\*.*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/, '$1');
}

/**
 * 检查 TS / TSX 源码里的内联样式，返回 [{ line, message }]。
 * options.colors=false 时跳过色值规则（登记过的数据常量、画布绘制、沙箱 iframe 内容）。
 */
export function checkScript(text, { colors = true } = {}) {
  const problems = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = codeOnly(raw);
    if (!line.trim()) return;
    const report = (message) => problems.push({ line: index + 1, message });
    // 只看字符串里的 !important（内联样式、CSS 字符串）；JSX 文本里提到它不算。
    if (/['"`][^'"`<>]*!\s*important/i.test(line)) report('禁止 !important（内联样式同样适用）');
    const font = line.match(CODE_FONT_SIZE);
    if (font && !font[3]?.includes('${')) {
      const problem = fontSizeProblem(font[1] === undefined ? font[3] : `${font[1]}px`);
      if (problem) report(`内联 ${problem}`);
    }
    const radius = line.match(CODE_RADIUS);
    if (radius) {
      const value = /^\d+(\.\d+)?$/.test(radius[2].trim()) ? `${radius[2].trim()}px` : radius[2].trim();
      if (!/^0(px)?$/.test(value) && radiusProblem(value)) report('内联圆角应写进样式表并引用圆角令牌');
    }
    if (colors && CODE_COLOR.test(line)) report('代码中的色值应改用令牌，或在 check-quality.mjs 登记数据常量文件');
  });
  return problems;
}
