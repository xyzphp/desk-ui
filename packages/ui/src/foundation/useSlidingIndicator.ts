import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export interface SlidingIndicatorOptions {
  /** 查找当前激活项的 CSS 选择器。 */
  selector: string;
  /** 首次挂载时的起始项 CSS 选择器；匹配到不同元素时，从该位置弹性滑入当前激活项。 */
  initialSelector?: string;
  /** 'x' 仅同步横向位移与宽度（如 Tabs 下划线），'both' 完整同步位置与宽高（如分段滑块、侧栏滑块）。 */
  axis?: 'both' | 'x';
  /** 外部依赖变化时重新测量。 */
  deps?: readonly unknown[];
}

interface IndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const ELASTIC_DURATION_MS = 480;

function sameRect(a: IndicatorRect | null, b: IndicatorRect): boolean {
  return (
    a !== null &&
    Math.abs(a.left - b.left) <= 0.5 &&
    Math.abs(a.top - b.top) <= 0.5 &&
    Math.abs(a.width - b.width) <= 0.5 &&
    Math.abs(a.height - b.height) <= 0.5
  );
}

function readVisualRect(container: HTMLElement, indicator: HTMLElement): IndicatorRect {
  const cRect = container.getBoundingClientRect();
  const iRect = indicator.getBoundingClientRect();
  return {
    left: iRect.left - cRect.left - container.clientLeft + container.scrollLeft,
    top: iRect.top - cRect.top - container.clientTop + container.scrollTop,
    width: iRect.width,
    height: iRect.height,
  };
}

function measureItemRect(container: HTMLElement, item: HTMLElement): IndicatorRect | null {
  let left: number;
  let top: number;
  let width: number;
  let height: number;
  if (item.offsetParent === container) {
    left = item.offsetLeft;
    top = item.offsetTop;
    width = item.offsetWidth;
    height = item.offsetHeight;
  } else {
    const cRect = container.getBoundingClientRect();
    const aRect = item.getBoundingClientRect();
    left = aRect.left - cRect.left - container.clientLeft + container.scrollLeft;
    top = aRect.top - cRect.top - container.clientTop + container.scrollTop;
    width = aRect.width;
    height = aRect.height;
  }
  if (width <= 0 || height <= 0) return null;
  return { left, top, width, height };
}

function buildElasticKeyframes(from: IndicatorRect, to: IndicatorRect, axis: 'both' | 'x'): Keyframe[] {
  const dx = to.left - from.left;
  const dy = to.top - from.top;
  const horizontal = axis === 'x' || Math.abs(dx) >= Math.abs(dy);

  if (horizontal) {
    const movingRight = dx >= 0;
    const fromRight = from.left + from.width;
    const toRight = to.left + to.width;
    // 前缘先发、后缘略滞后，形成液态弹性拉长与清晰回弹。
    const midLeft = movingRight ? from.left + dx * 0.2 : from.left + dx * 0.8;
    const midRight = movingRight ? fromRight + (toRight - fromRight) * 0.8 : fromRight + (toRight - fromRight) * 0.2;
    const maxExtra = Math.min(Math.abs(dx) * 0.45, 56);
    const rawMidWidth = Math.max(Math.min(from.width, to.width), midRight - midLeft);
    const midWidth = Math.min(rawMidWidth, Math.max(from.width, to.width) + maxExtra);
    const clampedMidLeft = movingRight ? Math.min(midLeft, to.left) : Math.max(midLeft, to.left);
    const overshoot = Math.sign(dx) * Math.min(Math.abs(dx) * 0.08, 8);
    const rebound = -overshoot * 0.32;
    const midTop = axis === 'x' ? 0 : from.top + dy * 0.55;
    const midHeight = from.height + (to.height - from.height) * 0.55;
    const squash = axis === 'x' ? '' : ' scaleY(0.92)';

    if (axis === 'x') {
      return [
        { transform: `translate3d(${from.left}px, 0, 0)`, width: `${from.width}px` },
        { offset: 0.36, transform: `translate3d(${clampedMidLeft}px, 0, 0)`, width: `${midWidth}px` },
        { offset: 0.72, transform: `translate3d(${to.left + overshoot}px, 0, 0)`, width: `${to.width}px` },
        { offset: 0.88, transform: `translate3d(${to.left + rebound}px, 0, 0)`, width: `${to.width}px` },
        { transform: `translate3d(${to.left}px, 0, 0)`, width: `${to.width}px` },
      ];
    }
    return [
      {
        transform: `translate3d(${from.left}px, ${from.top}px, 0)`,
        width: `${from.width}px`,
        height: `${from.height}px`,
      },
      {
        offset: 0.36,
        transform: `translate3d(${clampedMidLeft}px, ${midTop}px, 0)${squash}`,
        width: `${midWidth}px`,
        height: `${midHeight}px`,
      },
      {
        offset: 0.72,
        transform: `translate3d(${to.left + overshoot}px, ${to.top}px, 0) scaleY(1.03)`,
        width: `${to.width}px`,
        height: `${to.height}px`,
      },
      {
        offset: 0.88,
        transform: `translate3d(${to.left + rebound}px, ${to.top}px, 0) scaleY(0.99)`,
        width: `${to.width}px`,
        height: `${to.height}px`,
      },
      {
        transform: `translate3d(${to.left}px, ${to.top}px, 0)`,
        width: `${to.width}px`,
        height: `${to.height}px`,
      },
    ];
  }

  const movingDown = dy >= 0;
  const fromBottom = from.top + from.height;
  const toBottom = to.top + to.height;
  const midTop = movingDown ? from.top + dy * 0.26 : from.top + dy * 0.76;
  const midBottom = movingDown
    ? fromBottom + (toBottom - fromBottom) * 0.76
    : fromBottom + (toBottom - fromBottom) * 0.26;
  const maxExtra = Math.min(Math.abs(dy) * 0.32, 26);
  const midHeight = Math.min(
    Math.max(Math.min(from.height, to.height), midBottom - midTop),
    Math.max(from.height, to.height) + maxExtra,
  );
  const clampedMidTop = movingDown ? Math.min(midTop, to.top) : Math.max(midTop, to.top);
  const overshoot = Math.sign(dy) * Math.min(Math.abs(dy) * 0.06, 6);
  const rebound = -overshoot * 0.32;

  return [
    {
      transform: `translate3d(${from.left}px, ${from.top}px, 0)`,
      width: `${from.width}px`,
      height: `${from.height}px`,
    },
    {
      offset: 0.36,
      transform: `translate3d(${from.left + dx * 0.55}px, ${clampedMidTop}px, 0) scaleX(0.95)`,
      width: `${from.width + (to.width - from.width) * 0.55}px`,
      height: `${midHeight}px`,
    },
    {
      offset: 0.72,
      transform: `translate3d(${to.left}px, ${to.top + overshoot}px, 0) scaleX(1.02)`,
      width: `${to.width}px`,
      height: `${to.height}px`,
    },
    {
      offset: 0.88,
      transform: `translate3d(${to.left}px, ${to.top + rebound}px, 0) scaleX(0.99)`,
      width: `${to.width}px`,
      height: `${to.height}px`,
    },
    {
      transform: `translate3d(${to.left}px, ${to.top}px, 0)`,
      width: `${to.width}px`,
      height: `${to.height}px`,
    },
  ];
}

/** 跟踪容器内当前激活项的位置与尺寸，驱动背景滑块或下划线以液态弹性平滑过渡；首次测量默认不播放位移动画，提供 initialSelector 时从该项滑入。 */
export function useSlidingIndicator(
  containerRef: RefObject<HTMLElement | null>,
  { selector, initialSelector, axis = 'both', deps = [] }: SlidingIndicatorOptions,
) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(false);
  const initialSelectorRef = useRef(initialSelector);
  const prevRectRef = useRef<IndicatorRect | null>(null);
  const animRef = useRef<Animation | null>(null);
  const [hasIndicator, setHasIndicator] = useState(false);

  useLayoutEffect(() => {
    initialSelectorRef.current = initialSelector;
  }, [initialSelector]);

  const update = useCallback(
    (animate: boolean) => {
      const container = containerRef.current;
      const indicator = indicatorRef.current;
      if (!container || !indicator) return;
      const active = container.querySelector<HTMLElement>(selector);
      if (!active) {
        animRef.current?.cancel();
        animRef.current = null;
        prevRectRef.current = null;
        indicator.style.opacity = '0';
        setHasIndicator(false);
        return;
      }
      const nextRect = measureItemRect(container, active);
      if (!nextRect) {
        animRef.current?.cancel();
        animRef.current = null;
        prevRectRef.current = null;
        indicator.style.opacity = '0';
        setHasIndicator(false);
        return;
      }

      const { left, top, width, height } = nextRect;
      // 目标几何未变化时（如本次渲染后紧随的 MutationObserver 微任务）保留正在播放的弹性动画。
      if (animate && readyRef.current && sameRect(prevRectRef.current, nextRect)) {
        return;
      }
      const isInitial = !readyRef.current;
      let prevRect = animRef.current ? readVisualRect(container, indicator) : prevRectRef.current;
      if (isInitial && initialSelectorRef.current) {
        const initialTarget = container.querySelector<HTMLElement>(initialSelectorRef.current);
        if (initialTarget && initialTarget !== active) {
          const initialRect = measureItemRect(container, initialTarget);
          if (initialRect) prevRect = initialRect;
        }
      }
      const view = container.ownerDocument?.defaultView;
      const reduced = view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
      const moved =
        prevRect !== null &&
        (Math.abs(nextRect.left - prevRect.left) > 1 ||
          Math.abs(nextRect.top - prevRect.top) > 1 ||
          Math.abs(nextRect.width - prevRect.width) > 1 ||
          Math.abs(nextRect.height - prevRect.height) > 1);
      const canElastic =
        animate && (!isInitial || prevRect !== null) && !reduced && moved && typeof indicator.animate === 'function';

      animRef.current?.cancel();
      animRef.current = null;

      if (!animate || isInitial || canElastic) {
        indicator.classList.remove('is-animated');
      } else {
        indicator.classList.add('is-animated');
      }
      if (axis === 'x') {
        indicator.style.transform = `translate3d(${left}px, 0, 0)`;
        indicator.style.width = `${width}px`;
      } else {
        indicator.style.transform = `translate3d(${left}px, ${top}px, 0)`;
        indicator.style.width = `${width}px`;
        indicator.style.height = `${height}px`;
      }
      indicator.style.opacity = '1';

      if (canElastic && prevRect) {
        const anim = indicator.animate(buildElasticKeyframes(prevRect, nextRect, axis), {
          duration: ELASTIC_DURATION_MS,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        });
        animRef.current = anim;
        anim.onfinish = () => {
          if (animRef.current === anim) animRef.current = null;
        };
        anim.oncancel = () => {
          if (animRef.current === anim) animRef.current = null;
        };
      }

      prevRectRef.current = nextRect;
      setHasIndicator(true);
      if (isInitial) {
        readyRef.current = true;
      }
    },
    [axis, containerRef, selector],
  );

  // 仅在容器或选择器变化时绑定观察器，避免每次切换激活项重建 ResizeObserver 触发首次回调打断过渡动画。
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mutationObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver(() => update(true)) : null;
    mutationObserver?.observe(container, {
      attributes: true,
      attributeFilter: ['aria-current', 'aria-pressed', 'aria-selected'],
      childList: true,
      subtree: true,
    });

    let lastWidth = container.clientWidth;
    let lastHeight = container.clientHeight;
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const nextWidth = container.clientWidth;
            const nextHeight = container.clientHeight;
            if (nextWidth === lastWidth && nextHeight === lastHeight) return;
            lastWidth = nextWidth;
            lastHeight = nextHeight;
            update(false);
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      animRef.current?.cancel();
      animRef.current = null;
      mutationObserver?.disconnect();
      resizeObserver?.disconnect();
    };
  }, [containerRef, update]);

  useLayoutEffect(() => {
    update(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [update, ...deps]);

  return { indicatorRef, hasIndicator };
}
