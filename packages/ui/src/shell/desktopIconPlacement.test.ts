import { describe, expect, it } from 'vitest';
import { desktopGridGeometry, fillDesktopRows } from './desktopIconPlacement';
import { widgetResizeSizes } from './WidgetResizeGrip';

const geometry = desktopGridGeometry({ placementMode: 'grid', iconSize: 56, canvasWidth: 12 * 98 - 14 }, undefined, 4);

describe('占满一行', () => {
  const fill = (...others: { id: string; column: number; row: number; width?: number; height?: number }[]) =>
    fillDesktopRows([{ id: 'bar', column: 4, row: 1, width: 3, height: 1 }, ...others], new Set(['bar']), geometry)[0];

  it('没有其他内容时铺满当前屏幕的全部列', () => {
    expect(geometry.columns).toBe(12);
    expect(fill({ id: 'other-row', column: 0, row: 2 })).toMatchObject({ column: 0, row: 1, width: 12 });
  });

  it('同一行有图标或其他小组件时停在它们旁边', () => {
    expect(
      fill({ id: 'icon', column: 0, row: 1 }, { id: 'tall', column: 9, row: 0, width: 3, height: 2 }),
    ).toMatchObject({ column: 1, width: 8 });
  });
});

describe('任意整列宽度', () => {
  const sizes = [{ cols: 3, rows: 1 }, { cols: 5, rows: 1 }];
  const resize = { label: '', sizes, onChange: () => {} };

  it('从最小档位逐列补到屏幕右边', () => {
    expect(widgetResizeSizes({ ...resize, anyWidth: true }, 6).map((size) => size.cols)).toEqual([3, 4, 5, 6]);
    expect(widgetResizeSizes(resize, 6)).toBe(sizes);
  });
});
