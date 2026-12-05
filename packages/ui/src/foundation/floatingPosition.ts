export type FloatingPlacement = 'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end' | 'right-start' | 'left-start';
export interface FloatingPoint { x: number; y: number }
/** 视口四周被宿主界面遮住、浮层不应进入的区域（CSS 像素）。 */
export interface FloatingSafeArea { top: number; right: number; bottom: number; left: number }

const noSafeArea: FloatingSafeArea = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * 读取根元素上的浮层安全区变量 `--ds-floating-safe-top/right/bottom/left`。
 * 嵌入宿主桌面的页面（宿主菜单栏、卡片列盖在页面之上）据此让菜单与弹出层避开被遮住的区域；未设置时为 0。
 */
export function readFloatingSafeArea(doc: Document): FloatingSafeArea {
  const style = doc.defaultView?.getComputedStyle(doc.documentElement);
  if (!style) return noSafeArea;
  const read = (side: keyof FloatingSafeArea) => {
    const value = Number.parseFloat(style.getPropertyValue(`--ds-floating-safe-${side}`));
    return Number.isFinite(value) && value > 0 ? value : 0;
  };
  return { top: read('top'), right: read('right'), bottom: read('bottom'), left: read('left') };
}

/** 视口坐标；沿锚点择侧，再把面板夹取到可视区域（扣除安全区）。 */
export function floatingPosition(
  anchor: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom' | 'width'>,
  size: Pick<DOMRect, 'width' | 'height'>,
  viewport: { width: number; height: number },
  placement: FloatingPlacement,
  gap: number,
  safe: FloatingSafeArea = noSafeArea,
) {
  const edge = 8;
  const minX = safe.left + edge, maxX = viewport.width - safe.right - edge;
  const minY = safe.top + edge, maxY = viewport.height - safe.bottom - edge;
  const clampX = (value: number) => Math.max(minX, Math.min(value, maxX - size.width));
  const clampY = (value: number) => Math.max(minY, Math.min(value, maxY - size.height));
  const [side, align] = placement.split('-');
  if (side === 'right' || side === 'left') {
    const right = anchor.right + gap, left = anchor.left - size.width - gap;
    const rightSpace = maxX - right, leftSpace = anchor.left - gap - minX;
    const preferRight = side === 'right';
    const useRight = preferRight
      ? rightSpace >= size.width || (leftSpace < size.width && rightSpace >= leftSpace)
      : leftSpace < size.width && (rightSpace >= size.width || rightSpace > leftSpace);
    return { left: clampX(useRight ? right : left), top: clampY(anchor.top) };
  }
  const below = anchor.bottom + gap;
  const above = anchor.top - size.height - gap;
  const preferTop = side === 'top';
  const fitsTop = above >= minY;
  const fitsBottom = below + size.height <= maxY;
  const top = preferTop ? (fitsTop || !fitsBottom ? above : below) : (fitsBottom || !fitsTop ? below : above);
  const left = align === 'end' ? anchor.right - size.width
    : align === 'start' ? anchor.left : anchor.left + (anchor.width - size.width) / 2;
  return { left: clampX(left), top: clampY(top) };
}
