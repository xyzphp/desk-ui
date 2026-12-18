import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '../foundation/ConfigProvider';
import { bootAnimations, BootAnimationMark, BootAnimationPicker } from './BootAnimation';

describe('BootAnimationMark', () => {
  it('默认渲染 aurora 且固定输出四个装饰节点并标记 aria-hidden', () => {
    const { container, rerender } = render(<BootAnimationMark />);
    const mark = container.querySelector('.ds-boot-mark')!;
    expect(mark).toHaveAttribute('data-boot-animation', 'aurora');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark.querySelectorAll(':scope > i')).toHaveLength(4);
    rerender(<BootAnimationMark variant="orbital" size="sm" />);
    expect(mark).toHaveAttribute('data-boot-animation', 'orbital');
    expect(mark).toHaveClass('ds-boot-mark--sm');
    expect(mark.querySelectorAll(':scope > i')).toHaveLength(4);
    rerender(<BootAnimationMark variant="cube" />);
    expect(mark).toHaveAttribute('data-boot-animation', 'cube');
    expect(mark.querySelectorAll('.ds-cube-layer')).toHaveLength(2);
    expect(mark.querySelectorAll('.ds-cube-face')).toHaveLength(12);
    rerender(<BootAnimationMark variant="cube3" />);
    expect(mark).toHaveAttribute('data-boot-animation', 'cube3');
    expect(mark.querySelectorAll('.ds-cube3-layer')).toHaveLength(3);
    expect(mark.querySelectorAll('.ds-cube3-face')).toHaveLength(18);
  });
});

describe('BootAnimationPicker', () => {
  it('渲染七种加载动画缩略卡片，标记当前项并支持点击与键盘切换', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<BootAnimationPicker value="aurora" onChange={onChange} />);
    expect(screen.getByRole('group', { name: '启动加载动画' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(bootAnimations.length);
    expect(screen.getByRole('button', { name: '极光流体' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '星环轨道' })).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: '星环轨道' }));
    expect(onChange).toHaveBeenLastCalledWith('orbital');
    const ripple = screen.getByRole('button', { name: '水波涟漪' });
    ripple.focus();
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith('ripple');
  });

  it('禁用状态阻止切换，文案可由 ConfigProvider 覆盖', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ConfigProvider labels={{ bootAnimationPicker: { aurora: 'Aurora Glow' } }}>
        <BootAnimationPicker value="aurora" onChange={onChange} disabled />
      </ConfigProvider>,
    );
    const aurora = screen.getByRole('button', { name: 'Aurora Glow' });
    expect(aurora).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '液态棱镜' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
