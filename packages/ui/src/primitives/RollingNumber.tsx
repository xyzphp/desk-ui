import { useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from 'react';
import { cx } from '../foundation/cx';

export interface ValueReelOptions {
  /** 'up' 表示新值从下方滚入，'down' 表示从上方滚入。 */
  direction?: 'up' | 'down';
  /** 动画时长（ms），默认 220。 */
  duration?: number;
  /** 是否在值变化时附加轻微模糊解晰。 */
  blur?: boolean;
  /** 禁用动效。 */
  disabled?: boolean;
}

/**
 * 轻量数值翻牌 Hook：保持宿主元素文本节点不变（兼容无障碍与精确文本查询），
 * 仅在值实际变更后播放纵向滚轮入场动画，首次挂载不触发且遵守减弱动效。
 */
export function useValueReel(
  targetRef: RefObject<HTMLElement | null>,
  value: string | number | null | undefined,
  { direction = 'up', duration = 220, blur = false, disabled = false }: ValueReelOptions = {},
) {
  const prevRef = useRef<string | null>(null);
  const animRef = useRef<Animation | null>(null);
  const token = value == null ? '' : String(value);

  useLayoutEffect(() => {
    const el = targetRef.current;
    if (!el || disabled) {
      prevRef.current = token;
      return;
    }
    const previous = prevRef.current;
    prevRef.current = token;
    if (previous === null || previous === token) return;
    const view = el.ownerDocument?.defaultView;
    if (view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof el.animate !== 'function') return;

    animRef.current?.cancel();
    const offset = direction === 'down' ? '-38%' : '38%';
    const from: Keyframe = blur
      ? { opacity: 0.25, transform: `translate3d(0, ${offset}, 0)`, filter: 'blur(3px)' }
      : { opacity: 0.25, transform: `translate3d(0, ${offset}, 0)` };
    const to: Keyframe = blur
      ? { opacity: 1, transform: 'translate3d(0, 0, 0)', filter: 'blur(0px)' }
      : { opacity: 1, transform: 'translate3d(0, 0, 0)' };

    const anim = el.animate([from, to], {
      duration,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    });
    animRef.current = anim;
    anim.onfinish = () => {
      if (animRef.current === anim) animRef.current = null;
    };
    anim.oncancel = () => {
      if (animRef.current === anim) animRef.current = null;
    };
  }, [blur, direction, disabled, duration, targetRef, token]);

  useLayoutEffect(
    () => () => {
      animRef.current?.cancel();
      animRef.current = null;
    },
    [],
  );
}

export interface RollingNumberProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** 要展示的数值或含数字文本（例如 12:34:56、85%、740 792）。 */
  value: string | number;
  /** 禁用滚动动效，仅静态渲染。 */
  disabled?: boolean;
}

interface RollingChar {
  char: string;
  /** 数位：第几组数字的第几位；整数部分从个位数起，所以 9 变 10 时个位仍与个位比较。 */
  place?: string;
}

/** 把文本拆成字符，并给每个数字标上数位。组从右往左编号，“12”变成“3/12”时总数不动。 */
function rollingChars(text: string): RollingChar[] {
  const parts = text.split(/(\d+)/);
  const groups = (parts.length - 1) / 2;
  return parts.flatMap((part, index) => {
    if (index % 2 === 0) return Array.from(part, (char) => ({ char }));
    const group = groups - (index + 1) / 2;
    const fraction = index > 1 && parts[index - 1] === '.';
    return Array.from(part, (char, at) => ({
      char,
      place: fraction ? `${group}.${at}` : `${group}:${part.length - 1 - at}`,
    }));
  });
}

/** 文本里的数字，忽略千位分隔；日期里的连字符不当作负号。 */
const numbersIn = (text: string) =>
  (text.replace(/(\d)[,\s](?=\d{3})/g, '$1').replace(/(\d)-/g, '$1 ').match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

function decreased(previous: string, next: string) {
  const before = numbersIn(previous);
  const after = numbersIn(next);
  const at = before.length === after.length ? before.findIndex((value, index) => value !== after[index]) : -1;
  return at >= 0 && after[at]! < before[at]!;
}

const digitsByPlace = (text: string) =>
  new Map(rollingChars(text).flatMap(({ char, place }) => (place ? [[place, char] as const] : [])));

/** 按位滚轮数字组件：同一数位的数字变化才滚动，增加时向上、减少时向下，保持等宽不抖动。 */
export function RollingNumber({ value, disabled = false, className, ...rest }: RollingNumberProps) {
  const text = String(value);
  const [state, setState] = useState({ text, previous: text, tick: 0 });
  if (state.text !== text) setState({ text, previous: state.text, tick: state.tick + 1 });
  const before = digitsByPlace(state.previous);
  const down = decreased(state.previous, state.text);
  return (
    <span {...rest} className={cx('ds-rolling-number', className)}>
      {rollingChars(text).map(({ char, place }, index) => {
        if (!place) {
          return (
            <span key={`s-${index}`} className="ds-rolling-char">
              {char}
            </span>
          );
        }
        const rolling = !disabled && before.get(place) !== char;
        return (
          <span key={place} className={cx('ds-rolling-slot', rolling && !before.has(place) && 'is-new')}>
            <span
              key={rolling ? `r-${state.tick}-${char}` : `k-${char}`}
              className={cx('ds-rolling-digit', rolling && 'is-rolling', rolling && down && 'is-down')}
            >
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
}
