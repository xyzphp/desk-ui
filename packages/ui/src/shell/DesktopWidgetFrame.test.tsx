import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Desktop } from './Desktop';
import { DesktopWidgetFrame } from './DesktopWidgetFrame';

describe('DesktopWidgetFrame', () => {
  it('keeps an embedded draft mounted when changing the frame density and material', () => {
    const content = (compact: boolean) => (
      <Desktop data-theme="dark" cardStyle={compact ? 'liquid' : 'frosted'}>
        <DesktopWidgetFrame title="Overview" compact={compact} disableRefraction tilt>
          <input aria-label="Draft" defaultValue="Original" />
        </DesktopWidgetFrame>
      </Desktop>
    );
    const view = render(content(false));
    const input = screen.getByRole('textbox', { name: 'Draft' });
    fireEvent.change(input, { target: { value: 'Keep this draft' } });
    view.rerender(content(true));
    expect(screen.getByRole('textbox', { name: 'Draft' })).toBe(input);
    expect(input).toHaveValue('Keep this draft');
    expect(screen.getByRole('article', { name: 'Overview' })).toHaveClass('is-compact');
    expect(screen.getByRole('article', { name: 'Overview' })).not.toHaveAttribute('data-card-tilt');
    expect(screen.getByRole('article', { name: 'Overview' })).toHaveAttribute('data-glass-still');
  });

  it('keeps frameless actions keyboard accessible and prevents a click from opening the parent', async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    const remove = vi.fn();
    render(
      <Desktop>
        <DesktopWidgetFrame
          title="Overview"
          frameless
          showDragHandle
          dragHandleLabel="Move overview"
          disableRefraction
          onClick={open}
          actions={[{ id: 'remove', label: 'Remove overview', icon: 'x', onClick: remove }]}
        >
          <p>Content</p>
        </DesktopWidgetFrame>
      </Desktop>,
    );
    expect(screen.getByLabelText('Move overview')).toHaveAttribute('data-widget-drag-handle', 'true');
    await user.tab();
    expect(screen.getByRole('button', { name: 'Remove overview' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(remove).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
  });
});
