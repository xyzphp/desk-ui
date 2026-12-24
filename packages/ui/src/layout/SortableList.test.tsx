import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SortableList, type SortableListItem } from './SortableList';
import { insertionIndex, reorderIds, sortOffsets } from './sortableModel';
import { edgeStep } from './sortMotion';
import { useSortableRows } from './useSortableRows';

const items: readonly SortableListItem[] = [
  { id: 'a', label: '甲' },
  { id: 'b', label: '乙' },
  { id: 'c', label: '丙', disabled: true },
  { id: 'd', label: '丁' },
];
describe('SortableList', () => {
  it('列表末尾操作参与键盘导航，排序回调只包含可排序条目', async () => {
    const changed = vi.fn();
    const add = vi.fn();
    render(
      <SortableList
        label="链接"
        items={items.slice(0, 2)}
        onOrderChange={changed}
        orientation="horizontal"
        dragMode="row"
        showMoveButtons={false}
        trailing={<button onClick={add}>添加链接</button>}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: '添加链接' }));
    expect(add).toHaveBeenCalledOnce();
    const row = screen.getByRole('listitem', { name: '甲' });
    row.focus();
    await userEvent.keyboard(' {ArrowRight}{Enter}');
    expect(changed).toHaveBeenLastCalledWith(['b', 'a']);
    expect(row).toHaveAttribute('aria-keyshortcuts', 'Space ArrowLeft ArrowRight Enter Escape');
  });

  it('空列表有末尾入口时直接显示入口', () => {
    render(<SortableList label="空分组" items={[]} onOrderChange={vi.fn()} trailing={<button>添加链接</button>} />);
    expect(screen.getByRole('button', { name: '添加链接' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });
  it('其他列表不能接受当前实例的拖动数据', () => {
    const first = vi.fn(),
      second = vi.fn();
    const data = new Map<string, string>();
    const transfer = {
      types: ['application/x-component-sort'],
      effectAllowed: '',
      dropEffect: '',
      setData: (type: string, value: string) => data.set(type, value),
      getData: (type: string) => data.get(type) ?? '',
    };
    render(
      <>
        <SortableList label="第一组" items={items} onOrderChange={first} />
        <SortableList label="第二组" items={items} onOrderChange={second} />
      </>,
    );
    fireEvent.dragStart(screen.getAllByRole('button', { name: '排序：甲' })[0]!, { dataTransfer: transfer });
    fireEvent.drop(screen.getByRole('list', { name: '第二组' }), { dataTransfer: transfer });
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });
  it('移动按钮与 Alt 方向键给出新顺序，禁用项不能移动或跨越', async () => {
    const changed = vi.fn();
    render(<SortableList label="排序" items={items} onOrderChange={changed} />);
    await userEvent.click(screen.getByRole('button', { name: '后移：甲' }));
    expect(changed).toHaveBeenLastCalledWith(['b', 'a', 'c', 'd']);
    expect(screen.getByRole('button', { name: '后移：乙' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '排序：丙' })).toBeDisabled();
    screen.getByRole('button', { name: '排序：乙' }).focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(changed).toHaveBeenLastCalledWith(['b', 'a', 'c', 'd']);
  });
  it('手柄键盘排序先定位后提交，Esc 取消，离开列表不抢焦点', async () => {
    const changed = vi.fn();
    render(
      <>
        <SortableList label="排序" items={items} onOrderChange={changed} />
        <button>外部</button>
      </>,
    );
    const handle = screen.getByRole('button', { name: '排序：甲' });
    await userEvent.click(handle);
    await userEvent.keyboard('{ArrowDown}{Escape}');
    expect(changed).not.toHaveBeenCalled();
    expect(handle).toHaveFocus();
    await userEvent.keyboard(' {ArrowDown}{Enter}');
    expect(changed).toHaveBeenLastCalledWith(['b', 'a', 'c', 'd']);
    await userEvent.click(handle);
    await userEvent.click(screen.getByRole('button', { name: '外部' }));
    expect(screen.getByRole('button', { name: '外部' })).toHaveFocus();
    expect(handle).toHaveAttribute('aria-pressed', 'false');
  });
  it('整行模式不显示手柄和移动按钮，键盘仍可完成排序', async () => {
    const changed = vi.fn();
    render(<SortableList label="排序" items={items} onOrderChange={changed} dragMode="row" showMoveButtons={false} />);
    const row = screen.getByRole('listitem', { name: '甲' });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    row.focus();
    await userEvent.keyboard(' {ArrowDown}{Enter}');
    expect(changed).toHaveBeenLastCalledWith(['b', 'a', 'c', 'd']);
  });
  it('整行模式长按并拖到目标条目后提交顺序', () => {
    const changed = vi.fn();
    const pointerEvent = (type: string, values: Record<string, number | string | boolean>) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
      return event;
    };
    vi.useFakeTimers();
    const view = render(
      <SortableList label="排序" items={items} onOrderChange={changed} dragMode="row" showMoveButtons={false} />,
    );
    try {
      const [first, second] = screen.getAllByRole('listitem');
      const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, clientX: 4, clientY: 4 };
      fireEvent(first!, pointerEvent('pointerdown', pointer));
      act(() => vi.advanceTimersByTime(430));
      fireEvent(second!, pointerEvent('pointermove', { ...pointer, clientY: 24 }));
      // 拖动中有跟随指针的影子（挂在列表内、不带源行的状态类），原位只淡化。
      const ghost = view.container.querySelector<HTMLElement>('.ds-drag-ghost');
      expect(ghost).not.toBeNull();
      expect(ghost!.closest('[data-sort-list]')).not.toBeNull();
      expect(ghost).toHaveAttribute('aria-hidden', 'true');
      expect(ghost).not.toHaveClass('is-dragging', 'is-drag-source');
      expect(ghost!.style.transform).toContain('translate3d(');
      expect(first).toHaveClass('is-drag-source');
      fireEvent(second!, pointerEvent('pointerup', { ...pointer, clientY: 24 }));
      expect(changed).toHaveBeenLastCalledWith(['b', 'a', 'c', 'd']);
      expect(view.container.querySelector('.ds-drag-ghost')).toBeNull();
    } finally {
      view.unmount();
      vi.useRealTimers();
    }
  });
  it('整行移动模式用原生预览拖动，普通点击不修改顺序', () => {
    const changed = vi.fn();
    const data = new Map<string, string>();
    const transfer = {
      types: ['application/x-component-sort'],
      effectAllowed: '',
      dropEffect: '',
      setData: (type: string, value: string) => data.set(type, value),
      getData: (type: string) => data.get(type) ?? '',
    };
    render(
      <SortableList
        label="排序"
        items={items.slice(0, 2)}
        onOrderChange={changed}
        dragMode="row"
        rowDragActivation="movement"
        showMoveButtons={false}
      />,
    );
    const [first, second] = screen.getAllByRole('listitem');
    expect(first).toHaveAttribute('draggable', 'true');
    fireEvent.click(first!);
    expect(changed).not.toHaveBeenCalled();
    fireEvent.dragStart(first!, { dataTransfer: transfer });
    const dragAt = (type: 'dragEnter' | 'dragOver' | 'drop', target: Element) => {
      const event = createEvent[type](target, { dataTransfer: transfer });
      Object.defineProperty(event, 'clientY', { value: 24 });
      fireEvent(target, event);
      return event.defaultPrevented;
    };
    dragAt('dragOver', second!);
    // 让位后空位移到指针下，浏览器先发 dragenter；接受它，立刻松手才算放下。
    expect(dragAt('dragEnter', first!)).toBe(true);
    dragAt('drop', first!);
    expect(changed).toHaveBeenLastCalledWith(['b', 'a']);
  });
  it('原生拖放只接收当前会话；数据变化取消旧拖动，只读隐藏操作', () => {
    const changed = vi.fn();
    const data = new Map<string, string>();
    const transfer = {
      types: ['application/x-component-sort'],
      effectAllowed: '',
      dropEffect: '',
      setData: (type: string, value: string) => data.set(type, value),
      getData: (type: string) => data.get(type) ?? '',
    };
    const { rerender } = render(<SortableList label="排序" items={items} onOrderChange={changed} />);
    fireEvent.dragStart(screen.getByRole('button', { name: '排序：甲' }), { dataTransfer: transfer });
    const row = screen.getByText('乙').closest('li')!;
    // jsdom 没有 DragEvent，init 里的 clientY 会丢失，所以直接在事件对象上写入。
    const dragAt = (type: 'dragOver' | 'drop', target: Element) => {
      const event = createEvent[type](target, { dataTransfer: transfer });
      Object.defineProperty(event, 'clientY', { value: 10 });
      fireEvent(target, event);
    };
    dragAt('dragOver', row);
    dragAt('drop', row);
    expect(changed).toHaveBeenLastCalledWith(['b', 'a', 'c', 'd']);
    changed.mockClear();
    fireEvent.dragStart(screen.getByRole('button', { name: '排序：甲' }), { dataTransfer: transfer });
    rerender(
      <SortableList label="排序" items={[items[1]!, items[0]!, items[2]!, items[3]!]} onOrderChange={changed} />,
    );
    fireEvent.drop(screen.getByRole('list'), { dataTransfer: transfer });
    expect(changed).not.toHaveBeenCalled();
    rerender(<SortableList label="排序" items={items} onOrderChange={changed} readOnly />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('让位与滚动', () => {
  /** 每行高 20、间隔 10，位移计入位置，和浏览器一致。 */
  const layout = () =>
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const row = this.closest<HTMLElement>('[data-sort-id]');
      if (!row) return new DOMRect(0, 0, 100, 200);
      const index = Array.from(row.parentElement!.children).indexOf(row);
      const shift = Number(/translate\(0px, (-?\d+)px\)/.exec(row.style.transform)?.[1] ?? 0);
      return new DOMRect(0, index * 30 + shift, 100, 20);
    });

  it('键盘定位时经过的条目让出位置，被移动的条目停在目标处，确认后清除位移', async () => {
    const rects = layout();
    try {
      render(<SortableList label="排序" items={items.slice(0, 2)} onOrderChange={vi.fn()} dragMode="row" />);
      const [first, second] = screen.getAllByRole('listitem');
      first!.focus();
      await userEvent.keyboard(' {ArrowDown}');
      expect(first!.style.transform).toBe('translate(0px, 30px)');
      expect(second!.style.transform).toBe('translate(0px, -30px)');
      expect(screen.getByRole('list')).toHaveAttribute('data-sorting');
      await userEvent.keyboard('{Enter}');
      expect(first!.style.transform).toBe('');
      expect(second!.style.transform).toBe('');
      expect(screen.getByRole('list')).not.toHaveAttribute('data-sorting');
    } finally {
      rects.mockRestore();
    }
  });

  it('条目尺寸不同时按被移动条目的尺寸让位，换行的网格移到相邻格子', () => {
    const column = [0, 50, 80].map((top, index) => ({ left: 0, top, width: 100, height: [40, 20, 30][index]! }));
    expect(sortOffsets(column, 0, 2)).toEqual([
      { x: 0, y: 70 },
      { x: 0, y: -50 },
      { x: 0, y: -50 },
    ]);
    expect(sortOffsets(column, 2, 0)).toEqual([
      { x: 0, y: 40 },
      { x: 0, y: 40 },
      { x: 0, y: -80 },
    ]);
    const grid = [0, 1, 2, 3].map((index) => ({
      left: (index % 2) * 60,
      top: Math.floor(index / 2) * 60,
      width: 50,
      height: 50,
    }));
    expect(sortOffsets(grid, 0, 2)).toEqual([
      { x: 0, y: 60 },
      { x: -60, y: 0 },
      { x: 60, y: -60 },
      { x: 0, y: 0 },
    ]);
    expect(sortOffsets(grid, 1, 1).every(({ x, y }) => !x && !y)).toBe(true);
  });

  it('只在靠近边缘时滚动，越近越快', () => {
    expect(edgeStep(200, 0, 400)).toBe(0);
    expect(edgeStep(390, 0, 400)).toBeGreaterThan(edgeStep(360, 0, 400));
    expect(edgeStep(5, 0, 400)).toBeLessThan(0);
    expect(edgeStep(5, 10, 10)).toBe(0);
  });
});

describe('useSortableRows', () => {
  function Table({ onMove, disabled }: { onMove: (from: number, to: number) => void; disabled?: boolean }) {
    const rows = useSortableRows({ items: items.slice(0, 2), onMove, disabled });
    return (
      <>
        <table>
          <tbody {...rows.listProps}>
            {items.slice(0, 2).map((item) => (
              <tr key={item.id} {...rows.rowProps(item.id)}>
                <td>{item.label}</td>
                <td>
                  <input aria-label={`备注：${item.label}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.announcer}
      </>
    );
  }

  it('表格行用 Alt 加方向键移动并播报，从行内控件按下时不开始拖动', async () => {
    const move = vi.fn();
    const { rerender } = render(<Table onMove={move} />);
    const [first] = screen.getAllByRole('row');
    first!.focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(move.mock.calls).toEqual([[0, 1]]);
    expect(screen.getByRole('status')).toHaveTextContent('甲');
    const transfer = { setData: vi.fn(), effectAllowed: '' };
    fireEvent.pointerDown(screen.getByRole('textbox', { name: '备注：甲' }));
    const blocked = createEvent.dragStart(first!, { dataTransfer: transfer });
    fireEvent(first!, blocked);
    expect(blocked.defaultPrevented).toBe(true);
    expect(first).not.toHaveClass('is-dragging');
    fireEvent.pointerDown(screen.getByText('甲'));
    fireEvent.dragStart(first!, { dataTransfer: transfer });
    expect(first).toHaveClass('is-dragging', 'is-drag-source');
    fireEvent.dragEnd(first!, { dataTransfer: transfer });
    expect(first).not.toHaveClass('is-dragging');
    rerender(<Table onMove={move} disabled />);
    expect(first).toHaveAttribute('draggable', 'false');
    expect(first).toHaveAttribute('tabindex', '-1');
  });
});

describe('排序规则', () => {
  it('源移除后按目标前后插入，保留输入，拒绝固定项和非法目标', () => {
    const order = ['a', 'b', 'c', 'd'];
    expect(insertionIndex(order, 'a', 'b', true)).toBe(1);
    expect(reorderIds(order, 'a', 1, new Set(['c']))).toEqual(['b', 'a', 'c', 'd']);
    expect(order).toEqual(['a', 'b', 'c', 'd']);
    expect(reorderIds(order, 'a', 3, new Set(['c']))).toBe(order);
    expect(reorderIds(order, 'c', 0, new Set(['c']))).toBe(order);
    expect(reorderIds(order, 'a', NaN, new Set())).toBe(order);
  });
});
