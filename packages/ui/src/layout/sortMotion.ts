/** 看板与列表拖动共用的滚动和滑动。 */
export const SLIDE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EDGE = 56;
const MAX_SPEED = 18;

/** 指针离边缘越近滚得越快，返回这一帧要滚动的整数像素。 */
export function edgeStep(position: number, start: number, end: number) {
  const zone = Math.min(EDGE, (end - start) / 4);
  if (zone <= 0) return 0;
  const ease = (depth: number) => MAX_SPEED * Math.min(1, depth / zone) ** 2;
  let speed = 0;
  if (position < start + zone) speed = -ease(start + zone - position);
  else if (position > end - zone) speed = ease(position - (end - zone));
  return speed ? Math.sign(speed) * Math.max(1, Math.round(Math.abs(speed))) : 0;
}

export const reducedMotion = (view: Window | null | undefined) =>
  !!view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const scrollable = (overflow: string) => overflow === 'auto' || overflow === 'scroll';

/** 指针靠近边缘时滚动最近的、还能继续滚的祖先，最后才滚动整个页面。返回是否滚动了。 */
export function scrollNearEdge(start: HTMLElement | null, point: { x: number; y: number }) {
  const doc = start?.ownerDocument;
  const view = doc?.defaultView;
  if (!doc || !view) return false;
  const page = doc.scrollingElement;
  for (let element: Element | null = start; element; element = element.parentElement) {
    const root = element === page;
    const style = view.getComputedStyle(element);
    const vertical = element.scrollHeight > element.clientHeight + 1 && (root || scrollable(style.overflowY));
    const horizontal = element.scrollWidth > element.clientWidth + 1 && (root || scrollable(style.overflowX));
    if (!vertical && !horizontal) continue;
    const rect = root
      ? { left: 0, top: 0, right: view.innerWidth, bottom: view.innerHeight }
      : element.getBoundingClientRect();
    const { scrollLeft, scrollTop } = element;
    if (vertical)
      element.scrollTop += edgeStep(point.y, Math.max(0, rect.top), Math.min(view.innerHeight, rect.bottom));
    if (horizontal)
      element.scrollLeft += edgeStep(point.x, Math.max(0, rect.left), Math.min(view.innerWidth, rect.right));
    if (element.scrollLeft !== scrollLeft || element.scrollTop !== scrollTop) return true;
  }
  return false;
}

/** 元素已在新位置，从旧位置滑过来；不支持动画或减少动态效果时直接停在新位置。 */
export function slideFrom(element: HTMLElement, previous: { left: number; top: number }): Animation | undefined {
  if (typeof element.animate !== 'function' || reducedMotion(element.ownerDocument.defaultView)) return;
  const rect = element.getBoundingClientRect();
  const x = previous.left - rect.left;
  const y = previous.top - rect.top;
  if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) return;
  return element.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }], {
    duration: 180,
    easing: SLIDE,
  });
}
