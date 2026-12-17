import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export interface SlidingIndicatorOptions {
  /** 查找当前激活项的 CSS 选择器。 */
  selector: string;
  /** 'x' 仅同步横向位移与宽度（如 Tabs 下划线），'both' 完整同步位置与宽高（如分段滑块、侧栏滑块）。 */
  axis?: 'both' | 'x';
  /** 外部依赖变化时重新测量。 */
  deps?: readonly unknown[];
}

/** 跟踪容器内当前激活项的位置与尺寸，驱动背景滑块或下划线平滑过渡；首次测量不播放位移动画。 */
export function useSlidingIndicator(
  containerRef: RefObject<HTMLElement | null>,
  { selector, axis = 'both', deps = [] }: SlidingIndicatorOptions,
) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const readyRef = useRef(false);
  const [hasIndicator, setHasIndicator] = useState(false);

  const update = useCallback(
    (animate: boolean) => {
      const container = containerRef.current;
      const indicator = indicatorRef.current;
      if (!container || !indicator) return;
      const active = container.querySelector<HTMLElement>(selector);
      if (!active) {
        indicator.style.opacity = '0';
        setHasIndicator(false);
        return;
      }
      let left: number;
      let top: number;
      let width: number;
      let height: number;
      if (active.offsetParent === container) {
        left = active.offsetLeft;
        top = active.offsetTop;
        width = active.offsetWidth;
        height = active.offsetHeight;
      } else {
        const cRect = container.getBoundingClientRect();
        const aRect = active.getBoundingClientRect();
        left = aRect.left - cRect.left - container.clientLeft + container.scrollLeft;
        top = aRect.top - cRect.top - container.clientTop + container.scrollTop;
        width = aRect.width;
        height = aRect.height;
      }
      if (width <= 0 || height <= 0) {
        indicator.style.opacity = '0';
        setHasIndicator(false);
        return;
      }
      if (!animate || !readyRef.current) {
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
      setHasIndicator(true);
      if (!readyRef.current) {
        readyRef.current = true;
      }
    },
    [axis, containerRef, selector],
  );

  // 仅在容器或选择器变化时绑定观察器，避免每次切换激活项重建 ResizeObserver 触发首次回调打断过渡动画。
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const mutationObserver =
      typeof MutationObserver !== 'undefined' ? new MutationObserver(() => update(true)) : null;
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
