import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppCard, AppCardGrid } from './AppCard';

describe('AppCard / AppCardGrid', () => {
  it('插画卡片的主操作直接覆盖卡片，帮助按钮独立响应', () => {
    const open = vi.fn();
    render(<AppCard name="本地" illustration="/scene.svg" onOpen={open} headerAction={<button>帮助</button>} />);
    const action = screen.getByRole('button', { name: '本地' });
    expect(action.parentElement).toBe(screen.getByRole('article', { name: '本地' }));
    fireEvent.click(screen.getByRole('button', { name: '帮助' }));
    expect(open).not.toHaveBeenCalled();
    fireEvent.click(action);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('插画替代图标，地址无效时回退到图标', () => {
    const { container, rerender } = render(<AppCard name="本地" illustration="/scene.svg" />);
    expect(container.querySelector('.ds-app-card-art')).toHaveAttribute('src', '/scene.svg');
    expect(container.querySelector('.ds-app-card-icon')).toBeNull();
    rerender(<AppCard name="本地" illustration="javascript:void(0)" />);
    expect(container.querySelector('.ds-app-card-art')).toBeNull();
    expect(container.querySelector('.ds-app-card-icon')).not.toBeNull();
  });

  it('网格保留列表语义，每张卡片是以名称命名的 article', () => {
    render(
      <AppCardGrid aria-label="应用">
        <AppCard name="世界时钟" summary="多个时区并排显示" href="#/apps/clock" />
        {false}
        <AppCard name="服务状态" summary="检查服务是否在线" />
      </AppCardGrid>,
    );
    const list = screen.getByRole('list', { name: '应用' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('article', { name: '世界时钟' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '世界时钟' })).toBeInTheDocument();
  });

  it('href 渲染为链接，onOpen 渲染为按钮；底栏操作独立触发', () => {
    const onOpen = vi.fn();
    const onInstall = vi.fn();
    render(
      <>
        <AppCard name="世界时钟" href="#/apps/clock" />
        <AppCard
          name="服务状态"
          onOpen={onOpen}
          meta="版本 1.0.0"
          actions={
            <button type="button" onClick={onInstall}>
              安装
            </button>
          }
        />
      </>,
    );
    expect(screen.getByRole('link', { name: '世界时钟' })).toHaveAttribute('href', '#/apps/clock');
    fireEvent.click(screen.getByRole('button', { name: '安装' }));
    expect(onInstall).toHaveBeenCalledOnce();
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '服务状态' }));
    expect(onOpen).toHaveBeenCalledOnce();
    expect(screen.getByText('版本 1.0.0')).toBeInTheDocument();
  });

  it('没有打开动作时只展示名称；不可显示的图标地址回退为名称首字', () => {
    const { container } = render(
      <AppCard name="示例应用" icon={{ image: 'javascript:alert(1)' }} headingLevel={2} actions={false} />,
    );
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: '示例应用' })).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('示');
  });

  it('支持显式 tint 方向、auto 按种子稳定映射底色，以及独立于整卡的 headerAction', () => {
    const onOpen = vi.fn();
    const onMore = vi.fn();
    const { rerender } = render(
      <>
        <AppCard
          name="文章"
          summary="文章写作与公开阅读"
          tint="teal"
          onOpen={onOpen}
          headerAction={
            <button type="button" onClick={onMore}>
              更多
            </button>
          }
          meta="v1.0.0"
        />
        <AppCard name="监控" tintSeed="chatgpt-monitor" />
      </>,
    );
    expect(screen.getByRole('article', { name: '文章' })).toHaveAttribute('data-tint', 'teal');
    const firstAutoTint = screen.getByRole('article', { name: '监控' }).getAttribute('data-tint');
    expect(['blue', 'purple', 'teal', 'rose', 'amber']).toContain(firstAutoTint);
    fireEvent.click(screen.getByRole('button', { name: '更多' }));
    expect(onMore).toHaveBeenCalledOnce();
    expect(onOpen).not.toHaveBeenCalled();
    rerender(
      <>
        <AppCard name="文章" summary="文章写作与公开阅读" tint="teal" onOpen={onOpen} meta="v1.0.0" />
        <AppCard name="监控（重命名）" tintSeed="chatgpt-monitor" />
      </>,
    );
    expect(screen.getByRole('article', { name: '监控（重命名）' })).toHaveAttribute('data-tint', firstAutoTint);
  });

  it('支持 revealActions 悬停显示操作与禁用状态按钮', () => {
    const onOpen = vi.fn();
    render(
      <AppCard
        name="商店应用"
        revealActions
        onOpen={onOpen}
        actions={
          <button type="button" disabled>
            已安装
          </button>
        }
      />,
    );
    const card = screen.getByRole('article', { name: '商店应用' });
    expect(card).toHaveAttribute('data-reveal-actions', '');
    expect(screen.getByRole('button', { name: '已安装' })).toBeDisabled();
  });

  it.each(['list', 'compact', 'icon'] as const)('%s 排法只保留名称、简介与主要操作', (layout) => {
    const onOpen = vi.fn();
    render(
      <AppCardGrid layout={layout} aria-label="应用">
        <AppCard
          name="水族馆"
          summary="挑选海底鱼群"
          meta="壁纸"
          tags={<span>标签</span>}
          cover="/cover.webp"
          onOpen={onOpen}
          actions={<button type="button">安装</button>}
          headerAction={<button type="button">更多</button>}
        />
      </AppCardGrid>,
    );
    const card = screen.getByRole('article', { name: '水族馆' });
    expect(card).toHaveAttribute('data-layout', layout);
    expect(screen.queryByText('标签')).not.toBeInTheDocument();
    expect(card.querySelector('.ds-app-card-cover img') !== null).toBe(layout === 'compact');
    expect(screen.queryByText('挑选海底鱼群') !== null).toBe(layout !== 'icon');
    expect(screen.queryByText('壁纸') !== null).toBe(layout !== 'icon');
    const open = screen.getByRole('button', { name: '水族馆' });
    expect(open).toHaveAttribute('title', layout === 'icon' ? '挑选海底鱼群' : '水族馆');
    fireEvent.click(screen.getByRole('button', { name: '安装' }));
    fireEvent.click(screen.getByRole('button', { name: '更多' }));
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(open);
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it('封面加载失败时保留占位，不显示破图', () => {
    render(
      <AppCardGrid layout="compact">
        <AppCard name="水族馆" cover="/missing.webp" />
      </AppCardGrid>,
    );
    const cover = screen.getByRole('article').querySelector('.ds-app-card-cover')!;
    fireEvent.error(cover.querySelector('img')!);
    expect(cover).toBeInTheDocument();
    expect(cover.querySelector('img')).toBeNull();
  });
});
