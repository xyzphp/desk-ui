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

/** 按位滚轮数字组件：仅对实际发生变化的数字位播放垂直翻牌过渡，保持等宽不抖动。 */
export function RollingNumber({ value, disabled = false, className, ...rest }: RollingNumberProps) {
  const text = String(value);
  const [state, setState] = useState<{ prev: string; mask: string; tick: number }>({
    prev: text,
    mask: '',
    tick: 0,
  });
  if (state.prev !== text) {
    const prevChars = Array.from(state.prev);
    const nextChars = Array.from(text);
    const mask = nextChars.map((ch, idx) => (/\d/.test(ch) && ch !== prevChars[idx] ? '1' : '0')).join('');
    setState({ prev: text, mask, tick: state.tick + 1 });
  }
  const chars = Array.from(text);
  return (
    <span {...rest} className={cx('ds-rolling-number', className)}>
      {chars.map((char, index) => {
        const rolling = !disabled && state.mask[index] === '1';
        if (!/\d/.test(char)) {
          return (
            <span key={`s-${index}`} className="ds-rolling-char">
              {char}
            </span>
          );
        }
        return (
          <span key={`d-${index}`} className="ds-rolling-slot">
            <span
              key={rolling ? `r-${state.tick}-${char}` : `k-${char}`}
              className={cx('ds-rolling-digit', rolling && 'is-rolling')}
            >
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
}
