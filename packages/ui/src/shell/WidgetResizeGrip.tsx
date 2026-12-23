import { useState } from 'react';
import { usePointerGesture, type PointerPoint } from '../foundation/usePointerGesture';
import type { DesktopIconGridItem } from './DesktopIconGrid';

type Size = { cols: number; rows: number };
type Origin = PointerPoint & { dx: number; dy: number };

export function WidgetResizeGrip({ item }: { item: DesktopIconGridItem }) {
  const [preview, setPreview] = useState<Size>();
  const resize = item.resize;
  const sizes = resize?.sizes ?? [];
  const cols = item.width ?? 1;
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
  if (!resize || sizes.length < 2) return null;
  const label = resize.label + ' · ' + item.label + ' ' + cols + ' × ' + rows;
  return <>
    <button type="button" className="ds-widget-resize" aria-label={label} title={label}
      onPointerDown={(event) => {
        event.stopPropagation();
        const bounds = event.currentTarget.parentElement!.getBoundingClientRect();
        if (gesture.start(event, { x: event.clientX, y: event.clientY, dx: bounds.width / cols, dy: bounds.height / rows })) {
          event.currentTarget.focus({ preventScroll: true });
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
      <svg viewBox="0 0 26 26" aria-hidden="true">
        <path d="M 9 23.5 A 20 20 0 0 0 23.5 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </button>
    {preview && <div className="ds-widget-resize-preview" aria-hidden="true"
      style={{ width: preview.cols / cols * 100 + '%', height: preview.rows / rows * 100 + '%' }}>
      <span>{preview.cols} × {preview.rows}</span>
    </div>}
  </>;
}
