import { useEffect, useState } from 'react';
import { usePointerGesture, type PointerPoint } from '../foundation/usePointerGesture';
import type { DesktopIconGridItem } from './DesktopIconGrid';

type Size = { cols: number; rows: number };
type Origin = PointerPoint & { dx: number; dy: number };

/** 在固定档位之外，补上到 maxCols 为止的每一列宽度。 */
export function widgetResizeSizes({ sizes, anyWidth }: NonNullable<DesktopIconGridItem['resize']>, maxCols = 0) {
  if (!anyWidth || !sizes.length) return sizes;
  const rows = sizes[0]!.rows;
  const least = Math.min(...sizes.map((size) => size.cols));
  return Array.from({ length: Math.max(1, maxCols - least + 1) }, (_, index) => ({ cols: least + index, rows }));
}

export function WidgetResizeGrip({ item, cols = item.width ?? 1, maxCols }: {
  item: DesktopIconGridItem;
  /** 实际占用的列数；屏幕放不下或占满一行时与 item.width 不同。 */
  cols?: number;
  maxCols?: number;
}) {
  const [preview, setPreview] = useState<Size>();
  const resize = item.resize;
  const sizes = resize ? widgetResizeSizes(resize, maxCols) : [];
  const rows = item.height ?? 1;
  function nearest(start: Origin, point: PointerPoint) {
    const x = cols + (point.x - start.x) / start.dx;
    const y = rows + (point.y - start.y) / start.dy;
    const distance = (s: Size) => Math.hypot(s.cols - x, s.rows - y);
    return sizes.reduce<Size>((a, b) => distance(b) < distance(a) ? b : a, { cols, rows });
  }
  function commit(size: Size) {
    if (size.cols !== cols || size.rows !== rows) resize?.onChange(size.cols, size.rows);
  }
  const gesture = usePointerGesture<Origin>({
    move: (start, point) => setPreview(nearest(start, point)),
    finish(start, point) {
      setPreview(undefined);
      commit(nearest(start, point));
    },
    cancel: () => setPreview(undefined),
  });
  useEffect(() => {
    if (!preview) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      gesture.cancel();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [gesture, preview]);
  if (!resize || sizes.length < 2) return null;
  const label = resize.label + ' · ' + item.label + ' ' + cols + ' × ' + rows;
  return <>
    <button type="button" className="ds-widget-resize" aria-label={label} title={label}
      onPointerDown={(event) => {
        event.stopPropagation();
        const bounds = event.currentTarget.parentElement!.getBoundingClientRect();
        if (gesture.start(event, { x: event.clientX, y: event.clientY, dx: bounds.width / cols, dy: bounds.height / rows })) {
          if (event.currentTarget.ownerDocument.activeElement === event.currentTarget) {
            event.currentTarget.blur();
          }
          setPreview({ cols, rows });
        }
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.detail === 0) {
          const index = sizes.findIndex(s => s.cols === cols && s.rows === rows);
          commit(sizes[(index + 1) % sizes.length]!);
        }
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape') gesture.cancel();
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {item.shape === 'bar' ? (
        <svg viewBox="0 0 12 40" aria-hidden="true">
          <path d="M 4 7 A 25 25 0 0 1 4 33" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 26 26" aria-hidden="true">
          <path d="M 9 23.5 A 20 20 0 0 0 23.5 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
    </button>
    {preview && <div className="ds-widget-resize-preview" aria-hidden="true"
      style={{ width: preview.cols / cols * 100 + '%', height: preview.rows / rows * 100 + '%' }}>
      <span>{preview.cols} × {preview.rows}</span>
    </div>}
  </>;
}
