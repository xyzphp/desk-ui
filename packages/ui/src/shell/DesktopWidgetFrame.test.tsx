import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Desktop } from './Desktop';
import { DesktopWidgetFrame } from './DesktopWidgetFrame';

describe('DesktopWidgetFrame', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('animates only visible mouse-hovered widgets, even while the pointer is still', () => {
    const visibility = new Map<Element, (visible: boolean) => void>();
    vi.stubGlobal('IntersectionObserver', class {
      private notify: (entries: Partial<IntersectionObserverEntry>[]) => void;
      constructor(notify: (entries: Partial<IntersectionObserverEntry>[]) => void) {
        this.notify = notify;
      }
      observe(canvas: Element) {
        visibility.set(canvas, (visible) => this.notify([{
          isIntersecting: visible,
          boundingClientRect: new DOMRect(40, 10, 280, 220),
        }]));
      }
      disconnect() {}
    });
    let frame: FrameRequestCallback | undefined;
    const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
      frame = fn;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      if (id === 1) frame = undefined;
    });
    const view = render(
      <Desktop cardStyle="liquid" wallpaperMotion>
        <DesktopWidgetFrame title="First" frameless />
        <DesktopWidgetFrame title="Second" />
      </Desktop>,
    );
    const createImageData = vi.fn((width: number, height: number) => ({
      width, height, data: new Uint8ClampedArray(width * height * 4),
    }));
    const paint = vi.fn<(image: ImageData) => void>();
    const canvases = Array.from(view.container.querySelectorAll<HTMLCanvasElement>('.ds-glass-current'));
    expect(canvases).toHaveLength(2);
    for (const canvas of canvases) {
      vi.spyOn(canvas, 'getContext').mockReturnValue({ createImageData, putImageData: paint } as never);
    }
    const first = screen.getByRole('article', { name: 'First' });
    const second = screen.getByRole('article', { name: 'Second' });
    fireEvent.pointerEnter(first, { pointerType: 'touch' });
    expect(visibility.size).toBe(0);
    expect(request).not.toHaveBeenCalled();
    expect(canvases[0]!.getContext).not.toHaveBeenCalled();

    fireEvent.pointerEnter(first, { pointerType: 'mouse' });
    const notifyFirst = visibility.get(canvases[0]!)!;
    notifyFirst(true);
    expect(canvases[0]).toHaveAttribute('data-flowing');
    expect(canvases[1]).not.toHaveAttribute('data-flowing');
    expect(request).toHaveBeenCalledOnce();
    act(() => frame!(100));
    expect(paint).toHaveBeenCalledOnce();
    const shared = paint.mock.calls[0]![0];
    const before = shared.data.slice();
    act(() => frame!(600));
    expect(shared.data.some((value, index) => value !== before[index])).toBe(true);
    fireEvent.pointerLeave(first, { pointerType: 'mouse' });
    notifyFirst(true);
    expect(canvases[0]).not.toHaveAttribute('data-flowing');
    expect(frame).toBeUndefined();

    fireEvent.pointerEnter(second, { pointerType: 'mouse' });
    visibility.get(canvases[1]!)!(true);
    act(() => frame!(800));
    expect(paint).toHaveBeenCalledTimes(3);
    expect(paint.mock.calls[2]![0]).toBe(shared);
    visibility.get(canvases[1]!)!(false);
    expect(frame).toBeUndefined();
    visibility.get(canvases[1]!)!(true);
    expect(frame).toBeDefined();
    fireEvent(window, new Event('blur'));
    expect(frame).toBeUndefined();
    expect(canvases[1]).not.toHaveAttribute('data-flowing');
    fireEvent.pointerEnter(first, { pointerType: 'mouse' });
    visibility.get(canvases[0]!)!(true);
    expect(frame).toBeDefined();
    view.rerender(
      <Desktop cardStyle="liquid" liquidEffect="classic" wallpaperMotion>
        <DesktopWidgetFrame title="First" frameless />
        <DesktopWidgetFrame title="Second" />
      </Desktop>,
    );
    expect(view.container.querySelector('.ds-glass-current')).toBeNull();
    expect(screen.getByRole('article', { name: 'First' })).toBe(first);
    fireEvent.pointerEnter(first, { pointerType: 'mouse' });
    expect(frame).toBeUndefined();
    view.unmount();
    expect(frame).toBeUndefined();
  });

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
    expect(view.container.querySelector('.ds-glass-current')).toBeNull();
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
