import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSortableBoard, type SortableBoardMove } from './useSortableBoard';

interface Column {
  id: string;
  title: string;
  locked?: boolean;
  items: string[];
}

const initial: Column[] = [
  { id: 'a', title: '待处理', locked: true, items: ['a1', 'a2'] },
  { id: 'b', title: '进行中', items: ['b1', 'b2'] },
  { id: 'c', title: '已完成', items: [] },
];

function apply(columns: Column[], move: SortableBoardMove) {
  if (move.type === 'column') {
    const moving = columns.find((column) => column.id === move.id)!;
    const rest = columns.filter((column) => column.id !== move.id);
    const index = move.before ? rest.findIndex((column) => column.id === move.before) : rest.length;
    return [...rest.slice(0, index), moving, ...rest.slice(index)];
  }
  const next = columns.map((column) => ({ ...column, items: column.items.filter((item) => item !== move.id) }));
  const target = next.find((column) => column.id === move.to)!;
  const index = move.before ? target.items.indexOf(move.before) : target.items.length;
  target.items.splice(index, 0, move.id);
  return next;
}

function Board({ onMove, accept = true }: { onMove: (move: SortableBoardMove) => void; accept?: boolean }) {
  const [columns, setColumns] = useState(initial);
  const { ref, dragging, message } = useSortableBoard({
    version: JSON.stringify(columns.map((column) => [column.id, column.items])),
    onMove: (move) => {
      onMove(move);
      if (!accept) return false;
      setColumns((current) => apply(current, move));
    },
  });
  return (
    <div ref={ref} data-testid="board" data-dragging={dragging?.id ?? ''}>
      {columns.map((column) => (
        <section
          key={column.id}
          data-board-column={column.id}
          data-board-label={column.title}
          data-board-locked={column.locked || undefined}
        >
          <header data-board-column-handle>
            <button type="button">{column.title}</button>
          </header>
          <div data-board-items>
            {column.items.map((item) => (
              <article key={item} data-board-item={item} tabIndex={0}>
                <button type="button" data-board-focus="open">
                  {item}
                </button>
              </article>
            ))}
          </div>
        </section>
      ))}
      <span role="status">{message}</span>
    </div>
  );
}

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }) as DOMRect;

/** 列宽 100、间隔 20；条目高 40、间隔 10；隐藏的源条目不占位。 */
function mockLayout() {
  return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const columns = Array.from(this.ownerDocument.querySelectorAll('[data-board-column]'));
    const left = columns.indexOf(this.closest('[data-board-column]')!) * 120;
    if (this.matches('[data-board-column]')) return rect(left, 0, 100, 400);
    if (this.matches('[data-board-item]') && this.parentElement?.matches('[data-board-items]')) {
      const items = Array.from(this.parentElement.children).filter(
        (element) => element.matches('[data-board-item]') && !element.hasAttribute('data-board-source'),
      );
      return rect(left, items.indexOf(this) * 50, 100, 40);
    }
    return rect(0, 0, 0, 0);
  });
}

const pointerEvent = (type: string, values: Record<string, number | string | boolean>) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
  return event;
};
const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0 };

const item = (id: string) => document.querySelector<HTMLElement>(`[data-board-item="${id}"]`)!;
const itemsOf = (column: string) =>
  Array.from(document.querySelectorAll(`[data-board-column="${column}"] [data-board-item]`)).map(
    (element) => element.getAttribute('data-board-item'),
  );

describe('useSortableBoard', () => {
  afterEach(() => vi.restoreAllMocks());

  it('多选共用一个带数量的影子，取消时恢复全部来源', () => {
    mockLayout();
    const moved = vi.fn();
    const view = render(<Board onMove={moved} />);
    for (const id of ['a1', 'b1']) item(id).setAttribute('data-board-selected', '');
    fireEvent(item('a1'), pointerEvent('pointerdown', { ...pointer, clientX: 10, clientY: 10 }));
    fireEvent(document, pointerEvent('pointermove', { ...pointer, clientX: 150, clientY: 60 }));
    expect(view.container.querySelectorAll('[data-board-source]')).toHaveLength(2);
    expect(view.container.querySelector('.ds-board-ghost .ds-board-count')).toHaveTextContent('2');
    fireEvent(document, pointerEvent('pointercancel', pointer));
    expect(view.container.querySelector('[data-board-source]')).toBeNull();
    expect(moved).not.toHaveBeenCalled();
  });

  it('Alt 加方向键在列内与相邻列之间移动条目，焦点回到移动后的条目', async () => {
    const moved = vi.fn();
    render(<Board onMove={moved} />);
    item('a2').querySelector('button')!.focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    expect(moved).toHaveBeenLastCalledWith({ type: 'item', id: 'a2', from: 'a', to: 'a', before: 'a1', index: 0 });
    expect(itemsOf('a')).toEqual(['a2', 'a1']);
    expect(document.activeElement).toBe(item('a2').querySelector('[data-board-focus="open"]'));
    expect(screen.getByRole('status')).toHaveTextContent('a2 已移到“待处理”，第 1 项，共 2 项');

    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(moved).toHaveBeenLastCalledWith({ type: 'item', id: 'a2', from: 'a', to: 'b', before: 'b1', index: 0 });
    expect(itemsOf('b')).toEqual(['a2', 'b1', 'b2']);
    expect(document.activeElement).toBe(item('a2').querySelector('[data-board-focus="open"]'));
  });

  it('固定列不能移动，也不能被越过', async () => {
    const moved = vi.fn();
    render(<Board onMove={moved} />);
    screen.getByRole('button', { name: '进行中' }).focus();
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect(moved).not.toHaveBeenCalled();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(moved).toHaveBeenLastCalledWith({ type: 'column', id: 'b', before: null, index: 2 });
    screen.getByRole('button', { name: '待处理' }).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(moved).toHaveBeenCalledOnce();
  });

  it('拖到另一列松手：占位决定落点，宿主更新后影子与占位移除', () => {
    mockLayout();
    const moved = vi.fn();
    const view = render(<Board onMove={moved} />);
    fireEvent(item('a1'), pointerEvent('pointerdown', { ...pointer, clientX: 10, clientY: 10 }));
    fireEvent(document, pointerEvent('pointermove', { ...pointer, clientX: 150, clientY: 60 }));
    expect(view.container.querySelector('.ds-board-ghost')).not.toBeNull();
    expect(item('a1')).toHaveAttribute('data-board-source');
    expect(screen.getByTestId('board')).toHaveAttribute('data-dragging', 'a1');
    fireEvent(document, pointerEvent('pointerup', { ...pointer, clientX: 150, clientY: 60 }));
    expect(moved).toHaveBeenLastCalledWith({ type: 'item', id: 'a1', from: 'a', to: 'b', before: 'b2', index: 1 });
    expect(itemsOf('b')).toEqual(['b1', 'a1', 'b2']);
    expect(view.container.querySelector('.ds-board-ghost')).toBeNull();
    expect(view.container.querySelector('.ds-board-placeholder')).toBeNull();
    expect(item('a1')).not.toHaveAttribute('data-board-source');
    expect(screen.getByTestId('board')).toHaveAttribute('data-dragging', '');
  });

  it('移动不足阈值时不开始拖动，点击照常生效', () => {
    mockLayout();
    const moved = vi.fn();
    const clicked = vi.fn();
    render(<Board onMove={moved} />);
    const button = item('b1').querySelector('button')!;
    button.addEventListener('click', clicked);
    fireEvent(button, pointerEvent('pointerdown', { ...pointer, clientX: 130, clientY: 10 }));
    fireEvent(document, pointerEvent('pointermove', { ...pointer, clientX: 132, clientY: 11 }));
    fireEvent(document, pointerEvent('pointerup', { ...pointer, clientX: 132, clientY: 11 }));
    fireEvent.click(button);
    expect(document.querySelector('.ds-board-ghost')).toBeNull();
    expect(moved).not.toHaveBeenCalled();
    expect(clicked).toHaveBeenCalledOnce();
  });

  it('Esc 取消拖动，宿主拒绝时条目留在原位', () => {
    mockLayout();
    const moved = vi.fn();
    const view = render(<Board onMove={moved} accept={false} />);
    fireEvent(item('b2'), pointerEvent('pointerdown', { ...pointer, clientX: 130, clientY: 60 }));
    fireEvent(document, pointerEvent('pointermove', { ...pointer, clientX: 20, clientY: 10 }));
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
    expect(moved).not.toHaveBeenCalled();
    expect(view.container.querySelector('.ds-board-ghost')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('已取消移动');

    fireEvent(item('b2'), pointerEvent('pointerdown', { ...pointer, clientX: 130, clientY: 60 }));
    fireEvent(document, pointerEvent('pointermove', { ...pointer, clientX: 20, clientY: 10 }));
    fireEvent(document, pointerEvent('pointerup', { ...pointer, clientX: 20, clientY: 10 }));
    expect(moved).toHaveBeenLastCalledWith({ type: 'item', id: 'b2', from: 'b', to: 'a', before: 'a1', index: 0 });
    expect(itemsOf('b')).toEqual(['b1', 'b2']);
    expect(view.container.querySelector('.ds-board-placeholder')).toBeNull();
  });
});
