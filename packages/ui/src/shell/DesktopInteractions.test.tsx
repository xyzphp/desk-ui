import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DesktopIconGrid } from './DesktopIconGrid';
import { GroupedDesktopGrid } from './GroupedDesktopGrid';
import { DesktopPager } from './DesktopPager';
import { SelectionArea } from './SelectionArea';
import { WidgetLayout } from './WidgetLayout';
import { DockWorkspace } from './DockWorkspace';
import { desktopIconGroup, moveDesktopIconGroup } from './desktopIconGroup';
import { movePlacement, normalizeLayout } from './gridPlacement';
import {
  desktopGridGeometry,
  desktopIconMetrics,
  desktopIconRect,
  moveDesktopIcon,
  normalizeDesktopIcons,
  reorderDesktopIcons,
} from './desktopIconPlacement';

describe('桌面图标自动排列', () => {
  it('按原站规则将选中组插入目标位置，并按列紧凑排列', () => {
    const entries = ['a', 'b', 'c', 'd'].map((id, row) => ({ id, column: 0, row }));
    expect(reorderDesktopIcons(entries, new Set(['a', 'c']), 0, 2, 3)).toEqual([
      { id: 'b', column: 0, row: 0 },
      { id: 'd', column: 0, row: 1 },
      { id: 'a', column: 0, row: 2 },
      { id: 'c', column: 1, row: 0 },
    ]);
    expect(reorderDesktopIcons(entries, new Set(['d']), -1, -1, 3)[0]?.id).toBe('d');
  });
});

const rect = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  x: left,
  y: top,
  toJSON: () => ({}),
});
function pointer(target: Element | Document, type: string, x: number, y: number) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: 7, button: 0, isPrimary: true, clientX: x, clientY: y });
  fireEvent(target, event);
}
describe('desktop placement model', () => {
  it('整组避让占用位置并保持间距，自由摆放使用同一个 8px 偏移', () => {
    const layout = [
      { id: 'a', column: 0, row: 0 },
      { id: 'b', column: 1, row: 0 },
      { id: 'fixed', column: 3, row: 1 },
    ];
    const ids = new Set(['a', 'b']);
    const grid = desktopGridGeometry({ placementMode: 'grid', iconSize: 56, canvasWidth: 400 }, 4, 3);
    const placed = moveDesktopIconGroup(layout, desktopIconGroup(layout, ids, grid), { x: 196, y: 118 }, grid);
    expect(placed).toEqual([{ id: 'a', column: 1, row: 0 }, { id: 'b', column: 2, row: 0 }, layout[2]]);

    const free = desktopGridGeometry({ placementMode: 'free', iconSize: 56, canvasWidth: 520 }, 5, 3);
    const source = normalizeDesktopIcons(['a', 'b', 'fixed'], layout, free);
    const moved = moveDesktopIconGroup(source, desktopIconGroup(source, ids, free), { x: 53, y: 45 }, free)!;
    expect(moved.map((entry) => desktopIconRect(entry, free)).slice(0, 2)).toMatchObject([
      { x: 56, y: 48 },
      { x: 152, y: 48 },
    ]);
    expect(moved[2]).toBe(source[2]);
  });
  it('以原桌面的 14px 间隔计算格距，窗口变宽只增加可用列', () => {
    const narrow = desktopGridGeometry({ placementMode: 'grid', iconSize: 56, canvasWidth: 398 });
    const wide = desktopGridGeometry({ placementMode: 'grid', iconSize: 56, canvasWidth: 800 });
    expect(narrow.columns).toBe(4);
    expect(wide.columns).toBe(8);
    expect(desktopIconMetrics(56)).toEqual({ width: 84, height: 104, gap: 14, stepX: 98, stepY: 118 });
    expect(desktopIconRect({ id: 'a', column: 1, row: 1 }, narrow)).toEqual(
      desktopIconRect({ id: 'a', column: 1, row: 1 }, wide),
    );
  });
  it('自由摆放用 8px 微步，落点碰到另一图标时找最近的合法位置', () => {
    const geometry = desktopGridGeometry({ placementMode: 'free', iconSize: 56, canvasWidth: 300 }, undefined, 2);
    const entries = normalizeDesktopIcons(
      ['a', 'b'],
      [
        { id: 'a', column: 0, row: 0 },
        { id: 'b', column: 1, row: 0 },
      ],
      geometry,
    );
    const moved = moveDesktopIcon(entries, 'a', 1, 0, geometry);
    expect(desktopIconRect(moved![0]!, geometry)).toMatchObject({ x: 8, y: 0 });
    expect(moved?.[1]).toEqual(entries[1]);
  });
  it('限制坐标与跨度，冲突找空位，容量不足不覆盖现有项', () => {
    const result = normalizeLayout(
      ['a', 'b', 'c'],
      [
        { id: 'a', column: -4, row: Infinity, width: 8 },
        { id: 'b', column: 0, row: 0 },
      ],
      { columns: 2, rows: 1 },
      false,
    );
    expect(result).toEqual([{ id: 'a', column: 0, row: 0, width: 2, height: 1, zIndex: 0 }]);
    expect(movePlacement(result, 'a', 30, 30, { columns: 2, rows: 1 }, false)?.[0]?.column).toBe(0);
  });
  it('图标拒绝占用格，小组件可重叠，输入快照不被修改', () => {
    const input = [
      { id: 'a', column: 0, row: 0 },
      { id: 'b', column: 1, row: 0 },
    ];
    expect(movePlacement(input, 'a', 1, 0, { columns: 3, rows: 2 }, false)).toBeNull();
    expect(movePlacement(input, 'a', 1, 0, { columns: 3, rows: 2 }, true)?.[0]?.column).toBe(1);
    expect(input[0]?.column).toBe(0);
  });
});
describe('SelectionArea', () => {
  it('框选草稿不提交，结束保留禁用和区域外选择，Esc 和窗口失焦取消', () => {
    const change = vi.fn();
    const { container } = render(
      <SelectionArea label="区域" value={['outside', 'locked']} disabledIds={['locked']} onValueChange={change}>
        {(preview) => (
          <>
            <span data-selection-id="a">{preview.includes('a') ? '预览已选' : '未选'}</span>
            <span data-selection-id="locked">固定</span>
          </>
        )}
      </SelectionArea>,
    );
    const root = screen.getByRole('group', { name: '区域' });
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 300));
    Object.defineProperties(root, {
      scrollWidth: { configurable: true, value: 400 },
      scrollHeight: { configurable: true, value: 300 },
    });
    vi.spyOn(container.querySelector('[data-selection-id="a"]')!, 'getBoundingClientRect').mockReturnValue(
      rect(40, 40, 50, 50),
    );
    pointer(root, 'pointerdown', 10, 10);
    pointer(document, 'pointermove', 110, 110);
    expect(screen.getByText('预览已选')).toBeInTheDocument();
    expect(change).not.toHaveBeenCalled();
    fireEvent.keyDown(root, { key: 'Escape' });
    pointer(document, 'pointerup', 110, 110);
    expect(change).not.toHaveBeenCalled();
    pointer(root, 'pointerdown', 10, 10);
    fireEvent(window, new Event('blur'));
    pointer(document, 'pointerup', 110, 110);
    expect(change).not.toHaveBeenCalled();
    pointer(root, 'pointerdown', 10, 10);
    pointer(document, 'pointerup', 110, 110);
    expect(change).toHaveBeenCalledExactlyOnceWith(['outside', 'locked', 'a']);
  });
  it('键盘全选限定自身范围，输入文字和嵌套区域不被外层抢走', () => {
    const outer = vi.fn(),
      inner = vi.fn();
    render(
      <SelectionArea label="外层" onValueChange={outer}>
        <button data-selection-id="a">条目</button>
        <input aria-label="正文" />
        <SelectionArea label="内层" onValueChange={inner}>
          <span data-selection-id="b">内部</span>
        </SelectionArea>
      </SelectionArea>,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'a', ctrlKey: true });
    expect(outer).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole('group', { name: '外层' }), { key: 'a', ctrlKey: true });
    expect(outer).toHaveBeenLastCalledWith(['a']);
    fireEvent.keyDown(screen.getByRole('group', { name: '内层' }), { key: 'a', ctrlKey: true });
    expect(inner).toHaveBeenCalledExactlyOnceWith(['b']);
    expect(outer).toHaveBeenCalledTimes(1);
  });
});
describe('DesktopIconGrid / WidgetLayout', () => {
  it.each([1, 2] as const)('多选拖入 %s 格应用组，保留原有成员并一次追加全部应用', (span) => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const labels = { title: '组', rename: '改名', size: '大小', edit: '编辑', done: '完成', remove: '移出', split: '解散', hint: '确认' };
      const group = { id: 'group:g', name: '工具', span, appIds: ['c', 'd'] };
      const { container } = render(
        <GroupedDesktopGrid label="桌面" groups={[group]} folderLabels={labels} columns={4} rows={5}
          defaultSelectedIds={['b', 'a']} items={['a', 'b', 'c', 'd'].map((id) => ({ id, label: id }))}
          layout={[{ id: group.id, column: 0, row: 0 }, { id: 'a', column: 0, row: 2 }, { id: 'b', column: 0, row: 3 }]}
          onLayoutChange={change} />,
      );
      const canvas = container.querySelector('.ds-grid-canvas')!;
      Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
      const icon = canvas.querySelector('[data-selection-id="b"] .ds-grid-icon')!;
      pointer(icon, 'pointerdown', 42, 398);
      pointer(document, 'pointermove', 42, 44);
      act(() => { vi.advanceTimersByTime(450); });
      expect(canvas.querySelector('.is-group-target')).toHaveAttribute('data-selection-id', group.id);
      expect(canvas.querySelectorAll('.is-group-source')).toHaveLength(2);
      pointer(document, 'pointerup', 42, 44);
      expect(change).toHaveBeenCalledExactlyOnceWith(
        [expect.objectContaining({ id: group.id, column: 0, row: 0 })],
        [{ ...group, appIds: ['c', 'd', 'a', 'b'] }],
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('多选后右键合组，跳过小组件并按桌面位置排列应用', () => {
    const change = vi.fn();
    const labels = {
      title: '组', rename: '改名', size: '大小', edit: '编辑', done: '完成', remove: '移出', split: '解散', hint: '确认', create: '合成应用组',
    };
    const { container } = render(
      <GroupedDesktopGrid label="桌面" groups={[]} folderLabels={labels} columns={4} rows={4}
        defaultSelectedIds={['b', 'clock', 'a']} onLayoutChange={change}
        items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'clock', label: '时钟', kind: 'widget' }]} />,
    );
    fireEvent.contextMenu(container.querySelector('[data-selection-id="b"]')!);
    fireEvent.click(screen.getByRole('menuitem', { name: '合成应用组' }));
    expect(change).toHaveBeenCalledExactlyOnceWith(
      expect.arrayContaining([
        expect.objectContaining({ id: expect.stringMatching(/^group:/), column: 0, row: 0 }),
        expect.objectContaining({ id: 'clock' }),
      ]),
      [expect.objectContaining({ span: 2, appIds: ['a', 'b'] })],
    );
  });

  it('单图标停留后合组，取消拖动不提交，组沿用目标位置', () => {
    vi.useFakeTimers();
    try {
      const change = vi.fn();
      const labels = { title: '组', rename: '改名', size: '大小', edit: '编辑', done: '完成', remove: '移出', split: '解散', hint: '确认' };
      const { container } = render(
        <GroupedDesktopGrid label="桌面" groups={[]} folderLabels={labels} columns={4} rows={4}
          items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} onLayoutChange={change} />,
      );
      const canvas = container.querySelector('.ds-grid-canvas')!;
      Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
      const icon = canvas.querySelector('.ds-grid-icon')!;
      for (const end of ['pointercancel', 'pointerup']) {
        pointer(icon, 'pointerdown', 42, 44);
        pointer(document, 'pointermove', 42, 162);
        act(() => { vi.advanceTimersByTime(450); });
        expect(canvas.querySelector('.is-group-target')).toHaveAttribute('data-selection-id', 'b');
        pointer(document, end, 42, 162);
        if (end === 'pointercancel') expect(change).not.toHaveBeenCalled();
      }
      expect(change).toHaveBeenCalledExactlyOnceWith(
        [expect.objectContaining({ id: expect.stringMatching(/^group:/), column: 0, row: 1 })],
        [expect.objectContaining({ span: 2, appIds: ['b', 'a'] })],
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('多格应用组与同尺寸桌面小组件对齐网格外框', () => {
    const labels = { title: '组', rename: '改名', size: '大小', edit: '编辑', done: '完成', remove: '移出', split: '解散', hint: '确认' };
    const group = { id: 'group:tools', name: '运维工具', span: 3 as const, appIds: ['a', 'b'] };
    const { container } = render(
      <GroupedDesktopGrid label="桌面" groups={[group]} folderLabels={labels} columns={8} rows={4}
        items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'card', label: '监控', kind: 'widget', width: 3, height: 3 }]}
        layout={[{ id: group.id, column: 0, row: 0 }, { id: 'card', column: 3, row: 0 }]}
        onLayoutChange={() => {}} />,
    );
    const groupSlot = container.querySelector<HTMLElement>(`[data-selection-id="${group.id}"]`)!;
    const widgetSlot = container.querySelector<HTMLElement>('[data-selection-id="card"]')!;
    expect({ top: groupSlot.style.top, width: groupSlot.style.width, height: groupSlot.style.height })
      .toEqual({ top: widgetSlot.style.top, width: widgetSlot.style.width, height: widgetSlot.style.height });
  });

  it('显示小组件时保持小图标的纵向间距', () => {
    const icons = ['a', 'b'].map((id) => ({ id, label: id, app: { size: 44 } }));
    const grid = (visible: boolean) => (
      <DesktopIconGrid label="桌面" columns={4} rows={4}
        items={visible ? [...icons, { id: 'card', label: '卡片', kind: 'widget' }] : icons} />
    );
    const { container, rerender } = render(grid(false));
    const second = () => container.querySelectorAll<HTMLElement>('.ds-grid-icon-slot')[1]!.style.top;
    expect(second()).toBe('106px');
    rerender(grid(true));
    expect(second()).toBe('106px');
  });
  it('小组件每帧取最新指针位置，取消清除位移，快速松手仍按最终位置提交', () => {
    const change = vi.fn();
    const { container } = render(
      <DesktopIconGrid label="桌面" columns={4} rows={4} onLayoutChange={change}
        items={[{ id: 'card', label: '卡片', kind: 'widget', width: 2, height: 2 }]} />,
    );
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    const slot = container.querySelector<HTMLElement>('[data-widget-grid-item]')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
    const frame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(12);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    try {
      pointer(slot, 'pointerdown', 0, 0);
      pointer(document, 'pointermove', 20, 10);
      pointer(document, 'pointermove', 40, 20);
      expect(frame).toHaveBeenCalledOnce();
      act(() => frame.mock.calls[0]![0](1));
      expect(slot.style.transform).toBe('translate3d(40px, 20px, 0)');
      pointer(document, 'pointercancel', 40, 20);
      expect(slot.style.transform).toBe('');
      expect(change).not.toHaveBeenCalled();
      pointer(slot, 'pointerdown', 0, 0);
      pointer(document, 'pointermove', 20, 10);
      pointer(document, 'pointerup', 98, 118);
      expect(cancel).toHaveBeenCalledWith(12);
      expect(change).toHaveBeenCalledExactlyOnceWith([expect.objectContaining({ id: 'card', column: 1, row: 1 })]);
    } finally {
      frame.mockRestore();
      cancel.mockRestore();
    }
  });

  it('拖动松手产生的点击不触发内部按钮，下一次按下可以直接操作', () => {
    const action = vi.fn();
    const { container } = render(
      <DesktopIconGrid label="桌面" columns={4} rows={3} items={[
        { id: 'card', label: '卡片', kind: 'widget', width: 2, content: <button onClick={action}>添加</button> },
      ]} />,
    );
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
    const button = screen.getByRole('button', { name: '添加' });
    pointer(button.closest('[data-widget-grid-item]')!, 'pointerdown', 10, 10);
    pointer(document, 'pointermove', 110, 10);
    pointer(document, 'pointerup', 110, 10);
    fireEvent.click(button, { detail: 1 });
    expect(action).not.toHaveBeenCalled();
    pointer(button, 'pointerdown', 125, 20);
    pointer(button, 'pointerup', 125, 20);
    fireEvent.click(button, { detail: 1 });
    expect(action).toHaveBeenCalledOnce();
  });

  it('将鼠标与键盘菜单请求交给宿主，不冒泡到桌面背景', () => {
    const open = vi.fn();
    const backdrop = vi.fn();
    const item = { id: 'notes', label: '备忘录' };
    render(
      <div onContextMenu={backdrop}>
        <DesktopIconGrid label="桌面" items={[item]} onItemContextMenu={open} />
      </div>,
    );
    const icon = screen.getByRole('button', { name: '备忘录' });
    fireEvent.contextMenu(icon, { clientX: 40, clientY: 80 });
    expect(open).toHaveBeenCalledWith(item, { x: 40, y: 80 });
    expect(backdrop).not.toHaveBeenCalled();
    fireEvent.keyDown(icon, { key: 'F10', shiftKey: true });
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('自动排列时键盘调整顺序并返回紧凑位置', () => {
    const change = vi.fn();
    render(<DesktopIconGrid label="自动排列" rows={3} autoArrange items={[
      { id: 'a', label: '目录' }, { id: 'b', label: '文档' }, { id: 'c', label: '设置' },
    ]} onLayoutChange={change} />);
    fireEvent.keyDown(screen.getByRole('button', { name: '目录' }), { key: 'ArrowDown', altKey: true });
    expect(change).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ id: 'b', column: 0, row: 0 }),
      expect.objectContaining({ id: 'a', column: 0, row: 1 }),
      expect.objectContaining({ id: 'c', column: 0, row: 2 }),
    ]);
  });
  it('自动排列时桌面小组件保持原位，不参与自动排列，图标绕开小组件排布', () => {
    const change = vi.fn();
    const { container } = render(
      <DesktopIconGrid
        label="自动排列含小组件"
        columns={4}
        rows={3}
        autoArrange
        layout={[
          { id: 'w1', column: 0, row: 1, width: 2, height: 2 },
          { id: 'a', column: 3, row: 2 },
          { id: 'b', column: 2, row: 2 },
        ]}
        items={[
          { id: 'a', label: '目录' },
          { id: 'b', label: '文档' },
          { id: 'w1', label: '时钟', kind: 'widget', width: 2, height: 2 },
        ]}
        onLayoutChange={change}
      />,
    );
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
    const widget = container.querySelector<HTMLElement>('[data-widget-grid-item]')!;
    // 小组件保留在 (0, 1)，没有被排回 (0, 0)
    expect(widget).toHaveStyle({ left: '0px', top: '118px' });
    // 图标绕开小组件占用的 (0,1)-(1,2)：a 落 (0,0)，b 落 (1,0)
    expect(screen.getByRole('button', { name: '目录' }).closest('[data-selection-id]')).toHaveStyle({ left: '0px', top: '0px' });
    expect(screen.getByRole('button', { name: '文档' }).closest('[data-selection-id]')).toHaveStyle({ left: '98px', top: '0px' });
    // 拖动小组件到 (2, 0) 后，小组件固定在新位置，图标自动回到第 0 列紧凑排列
    pointer(widget, 'pointerdown', 10, 128);
    pointer(document, 'pointermove', 206, 10);
    pointer(document, 'pointerup', 206, 10);
    expect(change).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ id: 'a', column: 0, row: 0 }),
      expect.objectContaining({ id: 'b', column: 0, row: 1 }),
      expect.objectContaining({ id: 'w1', column: 2, row: 0 }),
    ]);
  });

  it('小组件支持点选加选与成组拖动，拖动任一已选小组件时图标与小组件整组跟随', () => {
    const change = vi.fn();
    const select = vi.fn();
    const action = vi.fn();
    const { container } = render(
      <DesktopIconGrid
        label="桌面组件成组拖动"
        columns={6}
        rows={4}
        items={[
          { id: 'icon-a', label: '目录' },
          { id: 'w1', label: '监控', kind: 'widget', width: 2, height: 1, content: <button onClick={action}>刷新</button> },
          { id: 'w2', label: '时钟', kind: 'widget', width: 2, height: 1 },
        ]}
        defaultLayout={[
          { id: 'icon-a', column: 0, row: 0 },
          { id: 'w1', column: 1, row: 0, width: 2, height: 1 },
          { id: 'w2', column: 3, row: 0, width: 2, height: 1 },
        ]}
        onLayoutChange={change}
        onSelectionChange={select}
      />,
    );
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 700 });
    const iconSlot = container.querySelector<HTMLElement>('[data-selection-id="icon-a"]')!;
    const w1 = container.querySelector<HTMLElement>('[data-selection-id="w1"]')!;
    const w2 = container.querySelector<HTMLElement>('[data-selection-id="w2"]')!;

    fireEvent.click(screen.getByRole('button', { name: '刷新' }));
    expect(action).toHaveBeenCalledOnce();
    expect(select).not.toHaveBeenCalled();

    fireEvent.click(w1);
    expect(w1).toHaveClass('is-selected');
    fireEvent.click(w2, { ctrlKey: true });
    fireEvent.click(screen.getByRole('button', { name: '目录' }), { ctrlKey: true });
    expect(w2).toHaveClass('is-selected');
    expect(select).toHaveBeenLastCalledWith(['w1', 'w2', 'icon-a']);

    const frame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(21);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    try {
      pointer(w1, 'pointerdown', 120, 10);
      pointer(document, 'pointermove', 140, 30);
      expect(frame).toHaveBeenCalledOnce();
      act(() => frame.mock.calls[0]![0](1));
      expect(w1.style.transform).toBe('translate3d(20px, 20px, 0)');
      expect(w2.style.transform).toBe('translate3d(20px, 20px, 0)');
      expect(iconSlot.style.transform).toBe('translate3d(20px, 20px, 0)');
      expect(change).not.toHaveBeenCalled();

      pointer(document, 'pointercancel', 140, 30);
      expect(w1.style.transform).toBe('');
      expect(w2.style.transform).toBe('');
      expect(iconSlot.style.transform).toBe('');
      expect(change).not.toHaveBeenCalled();

      pointer(w1, 'pointerdown', 120, 10);
      pointer(document, 'pointermove', 140, 128);
      pointer(document, 'pointerup', 120, 128);
      expect(change).toHaveBeenCalledExactlyOnceWith([
        expect.objectContaining({ id: 'icon-a', column: 0, row: 1 }),
        expect.objectContaining({ id: 'w1', column: 1, row: 1 }),
        expect.objectContaining({ id: 'w2', column: 3, row: 1 }),
      ]);
    } finally {
      frame.mockRestore();
      cancel.mockRestore();
    }
  });
  it('拖动任一已选图标，整组选中项跟随，取消不写入且松手一次提交', () => {
    const change = vi.fn();
    const { container } = render(
      <DesktopIconGrid
        label="成组拖动"
        columns={4}
        rows={3}
        items={[
          { id: 'a', label: '目录' },
          { id: 'b', label: '文档' },
          { id: 'fixed', label: '固定', disabled: true },
        ]}
        defaultLayout={[
          { id: 'a', column: 0, row: 0 },
          { id: 'b', column: 1, row: 0 },
          { id: 'fixed', column: 2, row: 1 },
        ]}
        defaultSelectedIds={['a', 'b', 'fixed']}
        onLayoutChange={change}
      />,
    );
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
    const a = screen.getByRole('button', { name: '目录' });
    const b = screen.getByRole('button', { name: '文档' });
    const fixed = screen.getByRole('button', { name: '固定' });
    pointer(b, 'pointerdown', 98, 0);
    pointer(document, 'pointermove', 118, 20);
    expect(a.closest('[data-selection-id]')).toHaveStyle({ transform: 'translate(20px, 20px)' });
    expect(b.closest('[data-selection-id]')).toHaveStyle({ transform: 'translate(20px, 20px)' });
    expect(fixed).not.toHaveAttribute('data-dragging');
    expect(change).not.toHaveBeenCalled();
    pointer(document, 'pointercancel', 118, 20);
    expect(b).not.toHaveAttribute('data-dragging');
    expect(change).not.toHaveBeenCalled();
    pointer(b, 'pointerdown', 98, 0);
    pointer(document, 'pointerup', 98, 118);
    expect(change).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ id: 'a', column: 0, row: 1 }),
      expect.objectContaining({ id: 'b', column: 1, row: 1 }),
      expect.objectContaining({ id: 'fixed', column: 2, row: 1 }),
    ]);
  });
  it('图标按住后连续跟随，松开才提交，取消或中途禁用恢复原位', () => {
    const change = vi.fn();
    const view = (locked = false) => (
      <DesktopIconGrid
        label="拖动"
        columns={2}
        rows={3}
        rowHeight={100}
        items={[{ id: 'a', label: '目录', disabled: locked }]}
        layout={[{ id: 'a', column: 0, row: 0 }]}
        onLayoutChange={change}
      />
    );
    const { container, rerender } = render(view());
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
    const icon = screen.getByRole('button', { name: '目录' });
    const slot = icon.closest('[data-selection-id]');
    expect(screen.getAllByRole('button')).toEqual([icon]);
    pointer(icon, 'pointerdown', 0, 0);
    pointer(document, 'pointermove', 20, 10);
    expect(slot).toHaveStyle({ transform: 'translate(20px, 10px)' });
    expect(icon).toHaveAttribute('data-dragging', 'true');
    expect(change).not.toHaveBeenCalled();
    pointer(document, 'pointercancel', 200, 100);
    pointer(document, 'pointerup', 200, 100);
    expect(icon).not.toHaveAttribute('data-dragging');
    expect(change).not.toHaveBeenCalled();
    pointer(icon, 'pointerdown', 0, 0);
    rerender(view(true));
    pointer(document, 'pointerup', 200, 100);
    expect(change).not.toHaveBeenCalled();
    rerender(view());
    pointer(icon, 'pointerdown', 0, 0);
    pointer(document, 'pointerup', 200, 100);
    expect(change.mock.calls[0]?.[0][0]).toMatchObject({ id: 'a', column: 1, row: 1 });
  });
  it('直接拖图标不能覆盖占用格，也不会把松手产生的点击当作选择或打开', () => {
    const move = vi.fn(),
      open = vi.fn(),
      select = vi.fn();
    const { container } = render(
      <DesktopIconGrid
        label="图标"
        columns={2}
        rows={1}
        items={[
          { id: 'a', label: '目录' },
          { id: 'b', label: '占用' },
        ]}
        onLayoutChange={move}
        onSelectionChange={select}
        onOpen={open}
      />,
    );
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 400 });
    const icon = screen.getByRole('button', { name: '目录' });
    pointer(icon, 'pointerdown', 10, 10);
    pointer(document, 'pointermove', 210, 10);
    // 拖动预览被限制在最后一列内（图标占位 84px + 14px 格距 = 98px），不会跟随指针越出网格。
    expect(icon.closest('[data-selection-id]')).toHaveStyle({ transform: 'translate(98px, 0px)' });
    pointer(document, 'pointerup', 210, 10);
    fireEvent.click(icon, { detail: 1 });
    fireEvent.doubleClick(icon, { detail: 2 });
    expect(move).not.toHaveBeenCalled();
    expect(select).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(icon.closest('[data-selection-id]')).toHaveStyle({ left: '0px' });
    pointer(icon, 'pointerdown', 10, 10);
    pointer(document, 'pointerup', 11, 10);
    fireEvent.click(icon, { detail: 1 });
    expect(select).toHaveBeenCalledExactlyOnceWith(['a']);
    expect(move).not.toHaveBeenCalled();
  });
  it('切换对齐模式时按当前布局换算，只有真实拖放提交位置', () => {
    const change = vi.fn();
    const view = (placementMode: 'grid' | 'free') => (
      <DesktopIconGrid
        label="图标"
        columns={2}
        rows={2}
        items={[{ id: 'a', label: '目录' }]}
        placementMode={placementMode}
        onLayoutChange={change}
      />
    );
    const { container, rerender } = render(view('free'));
    const canvas = container.querySelector<HTMLElement>('.ds-grid-canvas')!;
    Object.defineProperty(canvas, 'clientWidth', { configurable: true, value: 200 });
    const icon = screen.getByRole('button', { name: '目录' });
    const slot = icon.closest('[data-selection-id]');
    pointer(icon, 'pointerdown', 0, 0);
    pointer(document, 'pointerup', 57, 38);
    expect(slot).toHaveStyle({ left: '56px', top: '40px' });
    expect(change).toHaveBeenCalledTimes(1);
    rerender(view('grid'));
    expect(slot).toHaveStyle({ left: '98px', top: '0px' });
    rerender(view('free'));
    expect(slot).toHaveStyle({ left: '56px', top: '40px' });
    expect(change).toHaveBeenCalledTimes(1);
  });
  it('拒绝受控布局时保持位置，占用和禁用项不能移动；选择与打开分开', async () => {
    const move = vi.fn(),
      open = vi.fn(),
      select = vi.fn();
    render(
      <DesktopIconGrid
        label="图标"
        columns={3}
        rows={2}
        layout={[
          { id: 'a', column: 0, row: 0 },
          { id: 'b', column: 1, row: 0 },
        ]}
        items={[
          { id: 'a', label: '文件' },
          { id: 'b', label: '禁用', disabled: true },
        ]}
        onLayoutChange={move}
        onOpen={open}
        onSelectionChange={select}
      />,
    );
    const icon = screen.getByRole('button', { name: '文件' });
    fireEvent.keyDown(icon, { key: 'ArrowRight', altKey: true });
    expect(move).not.toHaveBeenCalled();
    fireEvent.keyDown(icon, { key: 'ArrowDown', altKey: true });
    expect(move.mock.calls[0]?.[0][0].row).toBe(1);
    expect(icon.closest('[data-selection-id]')).toHaveStyle({ top: '0px' });
    const lockedIcon = screen.getByRole('button', { name: '禁用' });
    expect(lockedIcon).toHaveAttribute('aria-disabled', 'true');
    fireEvent.keyDown(lockedIcon, { key: 'ArrowDown', altKey: true });
    expect(move).toHaveBeenCalledTimes(1);
    await userEvent.click(icon);
    expect(select).toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    fireEvent.keyDown(icon, { key: 'Enter' });
    expect(open).toHaveBeenCalledTimes(1);
  });
  it('卡片移动和置顶保持内容节点及草稿，禁用布局不禁用业务内容', async () => {
    const change = vi.fn();
    render(
      <WidgetLayout
        label="卡片"
        columns={3}
        rows={2}
        onLayoutChange={change}
        defaultLayout={[{ id: 'a', column: 0, row: 0, width: 2 }]}
        items={[{ id: 'a', title: '便签', content: <input aria-label="草稿" defaultValue="原文" /> }]}
      />,
    );
    const input = screen.getByRole('textbox', { name: '草稿' });
    await userEvent.type(input, '追加');
    fireEvent.keyDown(screen.getByRole('button', { name: '移动：便签' }), { key: 'ArrowDown', altKey: true });
    await userEvent.click(screen.getByRole('button', { name: '移到最前' }));
    expect(screen.getByRole('textbox')).toBe(input);
    expect(input).toHaveValue('原文追加');
    expect(change).toHaveBeenCalled();
  });
});
describe('DockWorkspace', () => {
  it('预览调用窗口激活，空应用调用启动，就地排序保留固定项和未知 id', async () => {
    const activate = vi.fn(),
      launch = vi.fn(),
      order = vi.fn();
    render(
      <DockWorkspace
        label="应用栏"
        order={['outside', 'a', 'b', 'c', 'd']}
        onOrderChange={order}
        onLaunch={launch}
        onActivateWindow={activate}
        items={[
          { id: 'a', label: '文件', windows: [{ id: 'w', title: '目录窗口', minimized: true }] },
          { id: 'b', label: '固定', disabled: true },
          { id: 'c', label: '设置' },
          { id: 'd', label: '笔记' },
        ]}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: '文件' }));
    const dialog = screen.getByRole('dialog', { name: '文件的窗口' });
    await userEvent.click(within(dialog).getByRole('button', { name: /目录窗口/ }));
    expect(activate).toHaveBeenCalledTimes(1);
    expect(launch).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: '设置' }));
    expect(launch).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: '调整应用顺序' }));
    expect(screen.getByRole('region', { name: '调整应用顺序' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '前移：设置' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: '后移：设置' }));
    expect(order).toHaveBeenCalledExactlyOnceWith(['outside', 'a', 'b', 'd', 'c']);
  });
});

describe('DesktopPager 缩放手柄选中时机', () => {
  it('移动端或分页桌面轻点可缩放组件时标记 data-selected，点空白或按 Esc 清除', () => {
    const onResize = vi.fn();
    render(
      <DesktopPager
        label="分页桌面"
        pageLabel={(p, total) => `第 ${p}/${total} 页`}
        items={[
          {
            id: 'w1',
            kind: 'widget',
            label: '时钟',
            width: 2,
            height: 2,
            content: <div>时钟内容</div>,
            resize: {
              label: '调整大小',
              sizes: [
                { cols: 2, rows: 2 },
                { cols: 4, rows: 2 },
              ],
              onChange: onResize,
            },
          },
        ]}
      />,
    );
    const pager = screen.getByLabelText('分页桌面');
    const cell = pager.querySelector<HTMLElement>('[data-pad-id="w1"]')!;
    expect(cell).not.toHaveAttribute('data-selected');

    const pointer = { pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, clientX: 20, clientY: 20 };
    fireEvent.pointerDown(cell, pointer);
    fireEvent.pointerUp(cell, pointer);
    expect(cell).toHaveAttribute('data-selected', 'true');
    expect(within(cell).getByRole('button', { name: /调整大小/ })).toBeInTheDocument();

    fireEvent.keyDown(pager, { key: 'Escape' });
    expect(cell).not.toHaveAttribute('data-selected');

    fireEvent.pointerDown(cell, pointer);
    fireEvent.pointerUp(cell, pointer);
    expect(cell).toHaveAttribute('data-selected', 'true');

    fireEvent.pointerDown(pager, pointer);
    fireEvent.pointerUp(pager, pointer);
    expect(cell).not.toHaveAttribute('data-selected');
  });

  it('DesktopPager 点按仅可拖动的固定尺寸小组件也会选中以显现底部拖拽条', () => {
    const onOrderChange = vi.fn();
    render(
      <DesktopPager
        label="分页桌面"
        pageLabel={(p, total) => `第 ${p}/${total} 页`}
        onOrderChange={onOrderChange}
        items={[
          {
            id: 'w-fixed',
            kind: 'widget',
            label: '状态',
            width: 2,
            height: 2,
            content: <div>状态内容</div>,
          },
        ]}
      />,
    );
    const pager = screen.getByLabelText('分页桌面');
    const cell = pager.querySelector<HTMLElement>('[data-pad-id="w-fixed"]')!;
    expect(cell.querySelector('.ds-desktop-grip')).toBeInTheDocument();
    expect(cell).not.toHaveAttribute('data-selected');

    const pointer = { pointerId: 2, pointerType: 'touch', isPrimary: true, button: 0, clientX: 24, clientY: 24 };
    fireEvent.pointerDown(cell, pointer);
    fireEvent.pointerUp(cell, pointer);
    expect(cell).toHaveAttribute('data-selected', 'true');
  });

  it('DesktopPager 把内嵌页面转发的 click() 当作轻点，控件的键盘触发不选中', () => {
    render(
      <DesktopPager
        label="分页桌面"
        pageLabel={(p, total) => `第 ${p}/${total} 页`}
        onOrderChange={vi.fn()}
        items={[
          {
            id: 'w-frame',
            kind: 'widget',
            label: '内嵌',
            width: 2,
            height: 2,
            content: (
              <article data-testid="frame-card">
                <button type="button">刷新</button>
              </article>
            ),
          },
        ]}
      />,
    );
    const cell = screen.getByLabelText('分页桌面').querySelector<HTMLElement>('[data-pad-id="w-frame"]')!;
    act(() => screen.getByRole('button', { name: '刷新' }).click());
    expect(cell).not.toHaveAttribute('data-selected');
    act(() => screen.getByTestId('frame-card').click());
    expect(cell).toHaveAttribute('data-selected', 'true');
  });

  it('指针拖动缩放手柄后不残留焦点框，拖动期间按 Esc 仍可取消预览', () => {
    const onResize = vi.fn();
    render(
      <DesktopPager
        label="分页桌面"
        pageLabel={(p, total) => `第 ${p}/${total} 页`}
        items={[
          {
            id: 'w-resize',
            kind: 'widget',
            label: '时钟',
            width: 2,
            height: 2,
            content: <div>时钟内容</div>,
            resize: {
              label: '调整大小',
              sizes: [
                { cols: 2, rows: 2 },
                { cols: 3, rows: 2 },
              ],
              onChange: onResize,
            },
          },
        ]}
      />,
    );
    const handle = screen.getByRole('button', { name: /调整大小/ });
    const cell = handle.parentElement!;
    fireEvent.pointerDown(handle, { pointerId: 1, isPrimary: true, button: 0, clientX: 100, clientY: 100 });
    expect(document.activeElement).not.toBe(handle);
    expect(cell.querySelector('.ds-widget-resize-preview')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(cell.querySelector('.ds-widget-resize-preview')).not.toBeInTheDocument();
    expect(onResize).not.toHaveBeenCalled();

    fireEvent.pointerDown(handle, { pointerId: 2, isPrimary: true, button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(document, { pointerId: 2, isPrimary: true, button: 0, clientX: 100, clientY: 100 });
    expect(document.activeElement).not.toBe(handle);
  });
});
