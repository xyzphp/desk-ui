import { createRef } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppIcon } from './AppIcon';
import { Desktop, useDesktop } from './Desktop';
import { Dock, DockItem } from './Dock';
import { MenuBar, MenuBarApp, ShowDesktopButton } from './MenuBar';
import { Notification, Popover } from './Overlay';
import { Calendar } from './Pickers';
import { Window, WindowControls, WindowPageTabs, WindowTitlebar, WindowUpdateAction } from './Window';

describe('WindowUpdateAction', () => {
  it('exposes the available version, blocks repeat requests and supports a menu entry', async () => {
    const user = userEvent.setup();
    const update = vi.fn();
    const view = render(<WindowUpdateAction label="Update to v2" state="available" onClick={update} />);
    expect(screen.getByRole('button', { name: 'Update to v2' }).querySelector('.lucide-circle-fading-arrow-up')).toBeInTheDocument();
    expect(view.container.querySelector('.ds-badge-indicator')).not.toBeNull();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(update).toHaveBeenCalledTimes(1);
    view.rerender(<WindowUpdateAction label="Updating" state="busy" onClick={update} />);
    expect(screen.getByRole('button', { name: 'Updating' })).toBeDisabled();
    expect(view.container.querySelector('.ds-badge-indicator')).toBeNull();
    view.rerender(<WindowUpdateAction label="Update to v2" hint="Install v2" state="available" menu onClick={update} />);
    const item = screen.getByRole('menuitem', { name: 'Install v2' });
    expect(item.querySelector('.lucide-circle-fading-arrow-up')).toBeInTheDocument();
    expect(item.querySelector('.ds-badge-indicator')).toBeInTheDocument();
    view.rerender(<WindowUpdateAction label="Check" hint="Check and install" menu onClick={update} />);
    expect(view.container.querySelector('.ds-badge-indicator')).toBeNull();
    await user.click(screen.getByRole('menuitem', { name: 'Check and install' }));
    expect(update).toHaveBeenCalledTimes(2);
  });
});

describe('WindowPageTabs', () => {
  it.each(['macos', 'windows'] as const)('mounts in the nearest %s titlebar and leaves gestures to the tabs', async (platform) => {
    const user = userEvent.setup();
    const select = vi.fn();
    const closeOthers = vi.fn();
    const maximize = vi.fn();
    const view = (embedded: boolean) => (
      <Desktop windowPlatform={platform}>
        <Window title="Library" geometry={{ x: 0, y: 0, width: 520, height: 320 }} embedded={embedded} onToggleMaximize={maximize}>
          <WindowPageTabs
            items={[{ id: 'a', label: 'All' }, { id: 'b', label: 'Recent' }]}
            value="a"
            onChange={select}
            onClose={vi.fn()}
            onCloseOthers={closeOthers}
          />
        </Window>
      </Desktop>
    );
    const { rerender } = render(view(false));
    const tab = screen.getByRole('tab', { name: 'Recent' });
    const bar = tab.closest('.ds-window-titlebar')!;
    expect(bar).toHaveAttribute('data-platform', platform);
    fireEvent.click(tab);
    expect(select).toHaveBeenCalledWith('b');
    fireEvent.doubleClick(tab);
    expect(maximize).not.toHaveBeenCalled();
    await user.pointer({ target: tab, keys: '[MouseRight]' });
    await user.click(screen.getByRole('menuitem', { name: '关闭其他' }));
    expect(closeOthers).toHaveBeenCalledWith('b');
    expect(screen.queryByRole('menu')).toBeNull();
    fireEvent.doubleClick(bar);
    expect(maximize).toHaveBeenCalledOnce();
    rerender(view(true));
    expect(screen.queryByRole('tablist')).toBeNull();
    rerender(view(false));
    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('ShowDesktopButton', () => {
  it('Windows 点击触发，macOS 停留触发一次，拖动经过和提前离开均取消', () => {
    vi.useFakeTimers();
    try {
      const activate = vi.fn();
      const button = <ShowDesktopButton label="显示桌面" onActivate={activate} />;
      const { rerender } = render(<Desktop dockStyle="windows">{button}</Desktop>);
      const corner = screen.getByRole('button', { name: '显示桌面' });
      fireEvent.pointerEnter(corner, { pointerType: 'mouse' });
      vi.advanceTimersByTime(400);
      expect(activate).not.toHaveBeenCalled();
      fireEvent.click(corner);
      rerender(<Desktop dockStyle="macos">{button}</Desktop>);
      fireEvent.pointerEnter(corner, { pointerType: 'mouse', buttons: 1 });
      vi.advanceTimersByTime(400);
      fireEvent.pointerLeave(corner);
      fireEvent.pointerEnter(corner, { pointerType: 'mouse' });
      fireEvent.pointerLeave(corner);
      vi.advanceTimersByTime(400);
      expect(activate).toHaveBeenCalledOnce();
      fireEvent.pointerEnter(corner, { pointerType: 'mouse' });
      vi.advanceTimersByTime(350);
      fireEvent.click(corner, { detail: 1 });
      expect(activate).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('WindowControls', () => {
  it('macOS：关闭在前；Windows：关闭在后', () => {
    const { rerender } = render(<WindowControls platform="macos" />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      '关闭窗口',
      '最小化窗口',
      '最大化窗口',
    ]);
    rerender(<WindowControls platform="windows" />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      '最小化窗口',
      '最大化窗口',
      '关闭窗口',
    ]);
  });

  it('最大化状态下按钮名称为还原并标记 aria-pressed', () => {
    render(<WindowControls platform="macos" maximized />);
    expect(screen.getByRole('button', { name: '还原窗口' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('最大化按钮兼作布局入口，支持点击和方向键', async () => {
    const onTileChange = vi.fn();
    const onToggleMaximize = vi.fn();
    render(<WindowControls maximized onTileChange={onTileChange} onToggleMaximize={onToggleMaximize} />);
    const trigger = screen.getByRole('button', { name: '窗口布局' });
    expect(screen.getAllByRole('button')).toHaveLength(3);
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    const layoutMenu = screen.getByRole('dialog', { name: '窗口布局' });
    expect(layoutMenu).toHaveClass('ds-window-layout');
    expect(layoutMenu).not.toHaveClass('ds-popover');
    expect(screen.getByRole('button', { name: '左侧分屏' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onTileChange).toHaveBeenCalledWith('left');
    expect(screen.queryByRole('dialog', { name: '窗口布局' })).toBeNull();
    expect(onToggleMaximize).not.toHaveBeenCalled();
    await userEvent.click(trigger);
    await userEvent.click(screen.getByRole('button', { name: '还原窗口' }));
    expect(onTileChange).toHaveBeenLastCalledWith();
  });

  it('点击回调对应动作', async () => {
    const onClose = vi.fn();
    render(<WindowControls platform="macos" onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: '关闭窗口' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('按平台顺序显示指定控件', () => {
    const { rerender } = render(<WindowControls platform="macos" controls={['close']} />);
    const closeButton = screen.getByRole('button', { name: '关闭窗口' });
    expect(closeButton).toHaveAttribute('data-window-action', 'close');
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['关闭窗口']);
    rerender(<WindowControls platform="windows" controls={['close', 'minimize']} />);
    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      '最小化窗口',
      '关闭窗口',
    ]);
    expect(screen.getByRole('button', { name: '最小化窗口' })).toHaveAttribute('data-window-action', 'minimize');
  });
});

describe('Window', () => {
  const geometry = { x: 10, y: 10, width: 400, height: 300 };

  it('浮窗预先启用位置过渡，连续切换布局复用原窗口，嵌入期间由模式动画接管', () => {
    const props = { title: '设置', geometry, children: '内容' };
    const { rerender } = render(<Window {...props} />);
    const win = screen.getByRole('dialog', { name: '设置' });
    expect(win).toHaveClass('has-layout-motion');
    rerender(<Window {...props} maximized />);
    expect(win).toHaveClass('has-layout-motion', 'is-maximized');
    expect(win).toHaveStyle({ width: '100%', minWidth: '0', minHeight: '0' });
    rerender(<Window {...props} tile="top-right" />);
    expect(win).toHaveAttribute('data-tile', 'top-right');
    expect(win).toHaveClass('has-layout-motion');
    rerender(<Window {...props} embedded />);
    expect(win).not.toHaveClass('has-layout-motion');
    rerender(<Window {...props} />);
    expect(screen.getByRole('dialog', { name: '设置' })).toBe(win);
    expect(win).toHaveClass('has-layout-motion');
    expect(win).toHaveStyle({ minWidth: '360px', minHeight: '240px' });
  });

  it.each([
    ['top-left', '左上', '0px', false],
    ['top-right', '右上', '50%', false],
    ['bottom-left', '左下', '0px', true],
    ['bottom-right', '右下', '50%', true],
  ] as const)('四角分屏 %s 取可用区域的一半宽高', async (tile, name, left, lower) => {
    const onTileChange = vi.fn();
    const props = { title: '设置', geometry, onTileChange, children: '内容' };
    const { rerender } = render(<Window {...props} />);
    await userEvent.click(screen.getByRole('button', { name: '窗口布局' }));
    await userEvent.click(screen.getByRole('button', { name }));
    expect(onTileChange).toHaveBeenCalledWith(tile);
    rerender(<Window {...props} tile={tile} />);
    const win = screen.getByRole('dialog', { name: '设置' });
    expect(win).toHaveStyle({ left, width: '50%' });
    expect(win.style.height).toContain('--ds-maximize-inset');
    expect(win.style.top).toBe(lower ? win.style.height : '0px');
  });

  it.each(['macos', 'windows'] as const)('%s 双击最大化直接进入全屏，取消单击菜单', async (platform) => {
    const onEnterFullscreen = vi.fn();
    const onToggleMaximize = vi.fn();
    render(
      <WindowControls
        platform={platform}
        onTileChange={vi.fn()}
        onEnterFullscreen={onEnterFullscreen}
        onToggleMaximize={onToggleMaximize}
      />,
    );
    const trigger = screen.getByRole('button', { name: '窗口布局' });
    await userEvent.dblClick(trigger);
    expect(onEnterFullscreen).toHaveBeenCalledTimes(1);
    expect(onToggleMaximize).not.toHaveBeenCalled();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('全屏操作由宿主处理，保留分屏位置并关闭布局菜单', async () => {
    const onEnterFullscreen = vi.fn();
    const onTileChange = vi.fn();
    render(
      <Window
        title="设置"
        geometry={geometry}
        tile="left"
        onTileChange={onTileChange}
        onEnterFullscreen={onEnterFullscreen}
      >
        内容
      </Window>,
    );
    await userEvent.click(screen.getByRole('button', { name: '窗口布局' }));
    await userEvent.click(await screen.findByRole('button', { name: '进入全屏' }));
    expect(onEnterFullscreen).toHaveBeenCalledTimes(1);
    expect(onTileChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: '窗口布局' })).toBeNull();
  });

  it('右侧分屏以半屏显示，菜单可还原原始浮窗', async () => {
    const onTileChange = vi.fn();
    const props = { title: '设置', geometry, onTileChange, children: '内容' };
    const { rerender } = render(<Window {...props} tile="right" />);
    const win = screen.getByRole('dialog', { name: '设置' });
    expect(win).toHaveStyle({ left: '50%', width: '50%' });
    expect(win.querySelector('.ds-resizer')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: '窗口布局' }));
    expect(screen.getByRole('button', { name: '右侧分屏' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: '还原窗口' }));
    expect(onTileChange).toHaveBeenCalledWith();
    rerender(<Window {...props} />);
    expect(win).toHaveStyle({ left: '10px', width: '400px' });
    expect(win.querySelector('.ds-resizer')).not.toBeNull();
  });

  it('macOS Dock 在中间帧保持窗口可见，快速还原沿原路径返回，再次收起重新定位', () => {
    const target = vi.fn(() => ({ x: 480, y: 730, width: 48, height: 48 }));
    const windowAt = (minimized: boolean) => (
      <Desktop dockStyle="macos" windowPlatform="windows">
        <Window title="设置" geometry={geometry} minimized={minimized} minimizeTarget={target}>
          内容
        </Window>
      </Desktop>
    );
    vi.useFakeTimers();
    try {
      const { rerender } = render(windowAt(false));
      const dialog = screen.getByRole('dialog');
      dialog.getBoundingClientRect = () => new DOMRect(10, 20, 400, 300);
      rerender(windowAt(true));
      expect(dialog).toHaveAttribute('inert');
      const start = dialog.style.transform;
      vi.advanceTimersByTime(270);
      expect(dialog).toHaveAttribute('data-dock-motion');
      expect(dialog.style.opacity).toBe('1');
      expect(dialog.style.clipPath).toContain('path(');
      expect(dialog.style.transform).not.toBe(start);
      const halfway = dialog.style.transform;
      rerender(windowAt(false));
      expect(dialog.style.transform).toBe(halfway);
      expect(target).toHaveBeenCalledOnce();
      vi.advanceTimersByTime(600);
      expect(dialog).not.toHaveAttribute('data-dock-motion');
      expect(dialog.style.transform).toBe('');
      rerender(windowAt(true));
      vi.advanceTimersByTime(600);
      expect(dialog).toHaveClass('is-minimized');
      expect(dialog).not.toHaveAttribute('data-dock-motion');
      expect(dialog.style.opacity).toBe('');
      target.mockReturnValue({ x: 620, y: 730, width: 48, height: 48 });
      rerender(windowAt(false));
      expect(target).toHaveBeenCalledTimes(3);
      expect(dialog.style.transform).toContain('410px');
      vi.advanceTimersByTime(600);
      expect(screen.getByRole('dialog')).toBe(dialog);
      expect(dialog.style.clipPath).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ['system', false, false],
    ['always', false, true],
    ['always', true, false],
  ] as const)('respects motion preference %s with forced colors %s', (motion, forced, plays) => {
    const target = vi.fn(() => ({ x: 440, y: 720 }));
    const view = (minimized: boolean) => (
      <Desktop dockStyle="macos">
        <Window title="Library" geometry={geometry} minimized={minimized} minimizeTarget={target} motion={motion}>
          Library
        </Window>
      </Desktop>
    );
    const { rerender, unmount } = render(view(false));
    const dialog = screen.getByRole('dialog');
    dialog.getBoundingClientRect = () => new DOMRect(10, 20, 400, 300);
    const previousMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query.includes('prefers-reduced-motion') || (forced && query.includes('forced-colors')),
      })),
    });
    try {
      rerender(view(true));
      expect(dialog.hasAttribute('data-dock-motion')).toBe(plays);
      expect(target).toHaveBeenCalledTimes(plays ? 1 : 0);
    } finally {
      if (previousMatchMedia) Object.defineProperty(window, 'matchMedia', previousMatchMedia);
      else Reflect.deleteProperty(window, 'matchMedia');
      unmount();
    }
  });

  it('以标题命名，使用所在 Desktop 的窗口平台，最小化时 aria-hidden', () => {
    render(
      <Desktop windowPlatform="windows">
        <Window title="设置" geometry={geometry} minimized>
          内容
        </Window>
      </Desktop>,
    );
    // aria-hidden 的元素在 dom-accessibility-api 中名称为空，改为直接检查 aria-label。
    const dialog = screen.getByRole('dialog', { hidden: true });
    expect(dialog).toHaveAttribute('aria-label', '设置');
    expect(dialog).toHaveAttribute('data-platform', 'windows');
    expect(dialog).toHaveAttribute('aria-hidden', 'true');
  });

  it('双击标题栏触发最大化切换', () => {
    const onToggleMaximize = vi.fn();
    render(
      <Window title="设置" geometry={geometry} onToggleMaximize={onToggleMaximize}>
        内容
      </Window>,
    );
    fireEvent.doubleClick(screen.getByRole('button', { name: '关闭窗口' }));
    expect(onToggleMaximize).not.toHaveBeenCalled();
    fireEvent.doubleClick(screen.getByText('设置'));
    expect(onToggleMaximize).toHaveBeenCalledTimes(1);
  });
});

describe('WindowTitlebar', () => {
  it('可保留原生 header 根标签并保持控件和标题为直接子节点', () => {
    render(
      <Desktop>
        <WindowTitlebar as="header" title="智能补全" controls={['close']} />
      </Desktop>,
    );
    const titlebar = screen.getByText('智能补全').parentElement;
    expect(titlebar?.tagName).toBe('HEADER');
    expect(titlebar?.children).toHaveLength(2);
    expect(titlebar?.firstElementChild).toHaveAttribute('aria-label', '窗口控制');
    expect(titlebar?.firstElementChild).toHaveClass('ds-window-controls', 'window-controls', 'traffic');
    expect(titlebar?.querySelector('[data-window-action="close"]')).toHaveClass('is-close', 't-close');
  });

  it('独立标题栏显式平台优先于外层桌面，并同步到控件', () => {
    render(
      <Desktop windowPlatform="windows">
        <WindowTitlebar title="macOS 示例" platform="macos" aria-label="macOS 标题栏" />
        <WindowTitlebar title="Windows 示例" platform="windows" aria-label="Windows 标题栏" />
      </Desktop>,
    );
    const mac = screen.getByLabelText('macOS 标题栏');
    const windows = screen.getByLabelText('Windows 标题栏');
    expect(mac).toHaveAttribute('data-platform', 'macos');
    expect(windows).toHaveAttribute('data-platform', 'windows');
    expect(within(mac).getByRole('group', { name: '窗口控制' })).toHaveAttribute('data-platform', 'macos');
    expect(within(windows).getByRole('group', { name: '窗口控制' })).toHaveAttribute('data-platform', 'windows');
  });

  it('内嵌桌面中的窗口标题栏读取最近桌面的平台', () => {
    render(
      <Desktop windowPlatform="windows">
        <Window title="外层窗口" geometry={{ x: 0, y: 0, width: 600, height: 400 }}>
          <Desktop windowPlatform="macos">
            <Window title="内层窗口" geometry={{ x: 0, y: 0, width: 360, height: 240 }}>
              内容
            </Window>
          </Desktop>
        </Window>
      </Desktop>,
    );
    expect(screen.getByText('外层窗口').parentElement).toHaveAttribute('data-platform', 'windows');
    expect(screen.getByText('内层窗口').parentElement).toHaveAttribute('data-platform', 'macos');
  });
});

describe('AppIcon / DockItem', () => {
  it('Enter 打开桌面图标，点击选中', async () => {
    const onOpen = vi.fn();
    const onSelect = vi.fn();
    render(<AppIcon variant="desktop" label="表单" icon="text-cursor-input" onOpen={onOpen} onSelect={onSelect} />);
    const icon = screen.getByRole('button', { name: '表单' });
    await userEvent.click(icon);
    expect(onSelect).toHaveBeenCalledTimes(1);
    icon.focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('Dock 项运行中显示指示点样式', () => {
    render(
      <DockItem label="布局" running>
        <AppIcon icon="layout-grid" />
      </DockItem>,
    );
    expect(screen.getByRole('button', { name: '布局' })).toHaveClass('is-running');
  });
});

describe('Popover', () => {
  const anchor = createRef<HTMLButtonElement>();
  it('Esc 与外部点击关闭，点击触发按钮不算外部', async () => {
    const onClose = vi.fn();
    render(
      <>
        <button ref={anchor}>触发</button>
        <button>外部</button>
        <Popover anchor={anchor} open onClose={onClose}>
          菜单
        </Popover>
      </>,
    );
    await userEvent.click(screen.getByText('触发'));
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText('外部'));
    expect(onClose).toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('关闭时不渲染', () => {
    render(
      <Popover anchor={anchor} open={false}>
        菜单
      </Popover>,
    );
    expect(screen.queryByText('菜单')).not.toBeInTheDocument();
  });
});

describe('Calendar', () => {
  it('显示当月并高亮今天，翻月后更新标题', async () => {
    render(<Calendar today={new Date(2026, 10, 4)} />);
    expect(screen.getByText('2026 年 11 月')).toBeInTheDocument();
    expect(document.querySelector('.is-today')).toHaveTextContent('4');
    await userEvent.click(screen.getByRole('button', { name: '下个月' }));
    expect(screen.getByText('2026 年 12 月')).toBeInTheDocument();
  });
});

function CardStyleProbe({ label }: { label: string }) {
  const { cardStyle } = useDesktop();
  return <span data-testid={label}>{cardStyle}</span>;
}

describe('Desktop cardStyle', () => {
  it('默认为毛玻璃，支持切换液态玻璃且嵌套桌面互不泄漏', () => {
    const { container } = render(
      <Desktop data-theme="dark">
        <CardStyleProbe label="default-desktop" />
        <Desktop cardStyle="liquid">
          <CardStyleProbe label="liquid-desktop" />
          <Desktop cardStyle="frosted">
            <CardStyleProbe label="nested-frosted" />
          </Desktop>
        </Desktop>
      </Desktop>,
    );
    const desktops = container.querySelectorAll('.ds-desktop');
    expect(desktops[0]).toHaveAttribute('data-card-style', 'frosted');
    expect(desktops[1]).toHaveAttribute('data-card-style', 'liquid');
    expect(desktops[2]).toHaveAttribute('data-card-style', 'frosted');
    expect(screen.getByTestId('default-desktop')).toHaveTextContent('frosted');
    expect(screen.getByTestId('liquid-desktop')).toHaveTextContent('liquid');
    expect(screen.getByTestId('nested-frosted')).toHaveTextContent('frosted');
  });

  it('液态玻璃桌面为系统栏、Dock 与浮层保留作用域隔离及嵌套回退', () => {
    const anchor = createRef<HTMLButtonElement>();
    const { container } = render(
      <Desktop data-theme="dark" cardStyle="liquid" dockStyle="windows">
        <MenuBar
          left={
            <button ref={anchor} type="button">
              系统菜单
            </button>
          }
        />
        <Dock>
          <DockItem label="文件管理">
            <AppIcon icon="folder" />
          </DockItem>
        </Dock>
        <Popover anchor={anchor} open>
          <div>弹出菜单项</div>
        </Popover>
        <Notification title="系统消息" message="完成" variant="inline" />
        <Desktop cardStyle="frosted" dockStyle="macos">
          <MenuBar left={<MenuBarApp>示例桌面</MenuBarApp>} />
          <Dock>
            <DockItem label="示例应用">
              <AppIcon icon="folder" />
            </DockItem>
          </Dock>
        </Desktop>
      </Desktop>,
    );
    const desktops = container.querySelectorAll('.ds-desktop');
    expect(desktops[0]).toHaveAttribute('data-card-style', 'liquid');
    expect(desktops[0]).toHaveAttribute('data-dock-style', 'windows');
    expect(screen.getByText('弹出菜单项').closest('.ds-popover')?.closest('.ds-desktop')).toBe(desktops[0]);
    expect(screen.getByText('系统消息').closest('button')).toHaveClass('ds-notification--inline');
    expect(screen.getByText('系统消息').closest('.ds-desktop')).toBe(desktops[0]);
    expect(desktops[1]).toHaveAttribute('data-card-style', 'frosted');
    expect(desktops[1]).toHaveAttribute('data-dock-style', 'macos');
    expect(screen.getByText('示例桌面').closest('.ds-desktop')).toBe(desktops[1]);
    expect(screen.getByRole('button', { name: '示例应用' }).closest('.ds-desktop')).toBe(desktops[1]);
  });
});
