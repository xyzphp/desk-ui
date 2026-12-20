import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { WorkspaceModeSwitch } from './WorkspaceModeSwitch';

describe('WorkspaceModeSwitch', () => {
  it('supports keyboard navigation through the shared mode capsule', () => {
    const onChange = vi.fn();
    const onReorder = vi.fn();
    render(
      <WorkspaceModeSwitch
        ariaLabel="工作模式"
        options={[
          { value: 'desktop', label: '桌面' },
          { value: 'admin', label: '后台' },
        ]}
        value="desktop"
        onChange={onChange}
        onReorder={onReorder}
      />,
    );

    const desktop = screen.getByRole('button', { name: '桌面' });
    const admin = screen.getByRole('button', { name: '后台' });
    desktop.focus();
    fireEvent.keyDown(desktop, { key: 'ArrowRight' });

    expect(admin).toHaveFocus();
    expect(onChange).toHaveBeenCalledWith('admin');
    expect(onReorder).not.toHaveBeenCalled();
  });
});
