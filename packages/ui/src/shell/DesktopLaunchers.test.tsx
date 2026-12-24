import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CommandPalette } from './CommandPalette';
import { Launchpad } from './Launchpad';
import { WindowSwitcher } from './WindowSwitcher';
import { Desktop } from './Desktop';
import { DesktopCard } from './DesktopCard';

describe('CommandPalette', () => {
  it('玻璃选中项复用内嵌表面，方向键与鼠标切换时跟随当前项', async () => {
    const execute = vi.fn();
    const content = (variant: 'default' | 'glass') => <div data-theme="dark"><Desktop cardStyle="clear">
      <DesktopCard title="快捷操作" collapsible={false}>
        <CommandPalette label="命令" variant={variant} items={[
          { id: 'first', label: '第一项', shortcut: 'M' }, { id: 'second', label: '第二项', shortcut: 'W' },
        ]} onExecute={execute} />
      </DesktopCard>
    </Desktop></div>;
    const view = render(content('glass'));
    const first = screen.getByRole('option', { name: /^第一项\s*M$/ });
    const second = screen.getByRole('option', { name: /^第二项\s*W$/ });
    expect(first.querySelector('kbd')).toHaveTextContent('M');
    expect(second.querySelector('kbd')).toHaveTextContent('W');
    expect(first).toHaveClass('ds-glass-surface', 'ds-glass-surface--inset');
    expect(second).not.toHaveClass('ds-glass-surface');
    await userEvent.click(screen.getByRole('combobox'));
    await userEvent.keyboard('{ArrowDown}');
    expect(second).toHaveAttribute('aria-selected', 'true');
    expect(second).toHaveClass('ds-glass-surface', 'ds-glass-surface--inset');
    expect(first).not.toHaveClass('ds-glass-surface');
    fireEvent.mouseMove(first);
    expect(first).toHaveClass('ds-glass-surface--inset');
    expect(second).not.toHaveClass('ds-glass-surface');
    expect(execute).not.toHaveBeenCalled();
    view.rerender(content('default'));
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(first).not.toHaveClass('ds-glass-surface');
  });

  const items = [{ id: 'a', label: '新建便签', keywords: ['note'] }, { id: 'b', label: '禁用命令', disabled: true },
    { id: 'c', label: '外观设置', keywords: ['theme'] }];
  it('虚拟焦点跳过禁用项，输入法不执行，搜索和 Enter 只回调一次', async () => {
    const execute = vi.fn(), cancel = vi.fn();
    render(<CommandPalette label="命令" items={items} onExecute={execute} onCancel={cancel} />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input); await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: '外观设置' })).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveFocus();
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(execute).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}'); expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0]![0].id).toBe('c');
    await userEvent.type(input, 'ｎｏｔｅ');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(input).toHaveAttribute('aria-activedescendant', screen.getByRole('option').id);
    await userEvent.keyboard('{Escape}'); expect(cancel).toHaveBeenCalledTimes(1);
  });
  it('按匹配程度排序，命中程度相同时保持原顺序，兜底项始终最后', async () => {
    render(<CommandPalette label="命令" onExecute={vi.fn()} items={[
      { id: 'web', label: '设置', fallback: true },
      { id: 'keyword', label: '主题', keywords: ['设置'] },
      { id: 'inside', label: '系统设置' },
      { id: 'inside-2', label: '桌面设置' },
      { id: 'start', label: '设置中心' },
    ]} />);
    const names = () => screen.getAllByRole('option').map((option) => option.textContent);
    expect(names()).toEqual(['主题', '系统设置', '桌面设置', '设置中心', '设置']);
    await userEvent.type(screen.getByRole('combobox'), '设置');
    expect(names()).toEqual(['设置中心', '系统设置', '桌面设置', '主题', '设置']);
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');
  });
  it('受控查询拒绝时恢复，加载冻结执行，空结果保留搜索入口', async () => {
    const execute = vi.fn(), query = vi.fn();
    const { rerender } = render(<CommandPalette label="命令" items={items} query="note" onQueryChange={query} onExecute={execute} />);
    await userEvent.type(screen.getByRole('combobox'), 'x');
    expect(query).toHaveBeenCalled(); expect(screen.getByRole('combobox')).toHaveValue('note');
    rerender(<CommandPalette label="命令" items={items} loading onExecute={execute} />);
    await userEvent.click(screen.getByRole('combobox')); await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(execute).not.toHaveBeenCalled();
    expect(screen.getAllByRole('option').every((option) => option.hasAttribute('disabled'))).toBe(true);
    rerender(<CommandPalette label="命令" items={[]} onExecute={execute} />);
    expect(screen.getByText('没有匹配的命令')).toBeInTheDocument();
  });
  it('玻璃卡片内保留搜索与选中项的说明、分组及单次执行', async () => {
    const execute = vi.fn(), filter = vi.fn();
    render(<div data-theme="dark"><Desktop cardStyle="clear">
      <DesktopCard title="快捷操作" tilt collapsible={false}>
        <CommandPalette label="命令" variant="glass" items={[
          { id: 'theme', label: '外观设置', description: '查看主题', group: '设置', keywords: ['theme'] },
        ]} filters={<button onClick={filter}>全部分类</button>} onExecute={execute} />
      </DesktopCard>
    </Desktop></div>);
    const input = screen.getByRole('combobox');
    await userEvent.type(input, 'theme');
    const category = screen.getByRole('button', { name: '全部分类' });
    expect(input.compareDocumentPosition(category) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await userEvent.click(category);
    expect(filter).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue('theme');
    expect(execute).not.toHaveBeenCalled();
    await userEvent.click(input);
    const option = screen.getByRole('option', { name: /^外观设置\s*查看主题\s*设置$/ });
    expect(option).toHaveClass('ds-glass-surface--inset');
    expect(option).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', option.id);
    expect(option.closest('.ds-desktop-card')).toHaveAttribute('data-card-material', 'liquid');
    await userEvent.keyboard('{Enter}');
    expect(execute).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0]![0].id).toBe('theme');
  });
});

describe('Launchpad', () => {
  it('按钮网格按列移动、跳过禁用项，别名过滤后仍保留一个 Tab 入口', async () => {
    const launch = vi.fn();
    render(<Launchpad label="启动器" columns={2} onLaunch={launch} items={[
      { id: 'a', name: '备忘录', keywords: ['note'] }, { id: 'b', name: '停用', disabled: true },
      { id: 'c', name: '文件' }, { id: 'd', name: '设置' },
    ]} />);
    await userEvent.click(screen.getByRole('button', { name: '备忘录' })); launch.mockClear();
    await userEvent.keyboard('{ArrowDown}'); expect(screen.getByRole('button', { name: '文件' })).toHaveFocus();
    await userEvent.keyboard('{Enter}'); expect(launch).toHaveBeenCalledTimes(1);
    expect(launch.mock.calls[0]![0].id).toBe('c');
    await userEvent.type(screen.getByRole('searchbox'), 'note');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: '备忘录' })).toHaveAttribute('tabindex', '0');
  });
});

describe('WindowSwitcher', () => {
  it('受控当前窗口不因定位而改变，预览 inert，确认 / 取消只回调', async () => {
    const activate = vi.fn(), cancel = vi.fn();
    const { container } = render(<WindowSwitcher label="切换" currentId="a" onActivate={activate} onCancel={cancel} items={[
      { id: 'a', title: '草稿', preview: <button>预览中的按钮</button> },
      { id: 'b', title: '停用窗口', disabled: true }, { id: 'c', title: '文件', minimized: true },
    ]} />);
    expect(screen.queryByRole('button', { name: '预览中的按钮' })).not.toBeInTheDocument();
    expect(container.querySelector('.ds-window-switcher-preview')).toHaveAttribute('inert');
    const current = screen.getByRole('button', { name: /草稿/ });
    current.focus(); await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: /文件/ })).toHaveFocus();
    expect(current).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Enter}'); expect(activate).toHaveBeenCalledTimes(1);
    expect(activate.mock.calls[0]![0].id).toBe('c');
    await userEvent.keyboard('{Escape}'); expect(cancel).toHaveBeenCalledTimes(1);
  });
});
