import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Desktop } from './Desktop';
import { DesktopCard, DesktopNote } from './DesktopCard';

function pointer(target: HTMLElement, type: string, x = 210, y = 120, pointerType = 'mouse', buttons = 0) {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, { pointerType, buttons, clientX: x, clientY: y });
  fireEvent(target, event);
}

function measure(card: HTMLElement) {
  return vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
    left: 10,
    top: 20,
    width: 200,
    height: 100,
    right: 210,
    bottom: 120,
    x: 10,
    y: 20,
    toJSON: () => ({}),
  });
}

describe.each(['liquid', 'clear'] as const)('DesktopCard %s tilt', (material) => {
  let frame: FrameRequestCallback | undefined;
  let media: {
    matches: boolean;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };
  const flush = () =>
    act(() => {
      const callback = frame;
      frame = undefined;
      callback?.(0);
    });
  beforeEach(() => {
    document.documentElement.dataset.theme = 'dark';
    frame = undefined;
    media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const otherMedia = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', (query: string) =>
      query.includes('prefers-reduced-motion: no-preference') ? media : otherMedia,
    );
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frame = callback;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      if (id === 1) frame = undefined;
    });
  });
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('inherits the material, bounds tilt, coalesces moves and keeps the hover geometry stable', () => {
    render(
      <Desktop cardStyle={material}>
        <DesktopCard title="Sample" />
      </Desktop>,
    );
    const card = screen.getByRole('article', { name: 'Sample' });
    const rect = measure(card);
    pointer(card, 'pointermove', 110, 70);
    pointer(card, 'pointermove');
    expect(window.requestAnimationFrame).toHaveBeenCalledOnce();
    flush();
    expect(card.style.getPropertyValue('--ds-card-tilt-x')).toBe('');
    expect(card.style.getPropertyValue('--ds-card-tilt-y')).toBe('');
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('100.00%');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('100.00%');
    pointer(card, 'pointermove', 900, 900);
    flush();
    expect(rect).toHaveBeenCalledOnce();
    expect(card.style.getPropertyValue('--ds-card-tilt-y')).toBe('');
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('100.00%');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('100.00%');
    pointer(card, 'pointerleave');
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('');
    pointer(card, 'pointermove', -100, -100);
    flush();
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('0.00%');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('0.00%');
    fireEvent(window, new Event('resize'));
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('');
    pointer(card, 'pointermove', 110, 70);
    flush();
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('50.00%');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('50.00%');
  });

  it('resets on press and ignores touch, pressed movement and paper notes', () => {
    render(
      <>
        <DesktopCard title="Sample" cardStyle={material} />
        <DesktopNote title="Paper" cardStyle={material} placement="note" />
      </>,
    );
    const card = screen.getByRole('article', { name: 'Sample' });
    const paper = screen.getByRole('article', { name: 'Paper' });
    measure(card);
    measure(paper);
    pointer(card, 'pointermove');
    flush();
    pointer(card, 'pointerdown');
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('');
    pointer(card, 'pointermove', 210, 120, 'mouse', 1);
    pointer(card, 'pointermove', 210, 120, 'touch');
    pointer(paper, 'pointermove');
    expect(frame).toBeUndefined();
  });

  it('adds a local wake to the current and clears it on cancellation or a material change', () => {
    vi.stubGlobal('CSS', { supports: (_property: string, value: string) => value.startsWith('blur(') });
    const context = {
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
      return (this.width === 160 ? context : null) as never;
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,');
    const content = (liquid: boolean, effect: 'classic' | 'water' = 'water') => (
      <Desktop cardStyle={liquid ? material : 'frosted'} liquidEffect={effect} wallpaperMotion>
        <DesktopCard title="First" />
        <DesktopCard title="Second" />
        <DesktopNote title="Paper" placement="note" />
      </Desktop>
    );
    const { rerender } = render(content(true));
    const first = screen.getByRole('article', { name: 'First' });
    const second = screen.getByRole('article', { name: 'Second' });
    const paper = screen.getByRole('article', { name: 'Paper' });
    expect(first.querySelector('.ds-glass-current')).toHaveAttribute('aria-hidden', 'true');
    expect(second.querySelector('.ds-glass-current')).toBeInTheDocument();
    expect(paper.querySelector('.ds-glass-current')).toBeNull();
    [first, second, paper].forEach(measure);
    const tap = (element: HTMLElement) => {
      fireEvent.pointerDown(element, { button: 0, pointerType: 'touch', isPrimary: true, clientX: 110, clientY: 70 });
      flush();
    };
    tap(first);
    expect(first).toHaveAttribute('data-glass-wave');
    expect(first.style.getPropertyValue('--ds-wave-image')).toContain('data:,');
    const [left, top] = first.style.getPropertyValue('--ds-wave-offset').split(' ').map(parseFloat);
    const [width, height] = first.style.getPropertyValue('--ds-wave-size').split(' ').map(parseFloat);
    expect(left! + width! / 2).toBeCloseTo(100, 0);
    expect(top! + height! / 2).toBeCloseTo(50, 0);
    tap(second);
    expect(first).not.toHaveAttribute('data-glass-wave');
    expect(second).toHaveAttribute('data-glass-wave');
    fireEvent.pointerCancel(second);
    expect(second.style.getPropertyValue('--ds-wave-image')).toBe('');
    expect(second.style.getPropertyValue('--ds-wave-offset')).toBe('');
    tap(paper);
    expect(paper).not.toHaveAttribute('data-glass-wave');
    tap(first);
    rerender(content(true, 'classic'));
    expect(first).not.toHaveAttribute('data-glass-wave');
    expect(first.querySelector('.ds-glass-current')).toBeNull();
    pointer(first, 'pointermove');
    flush();
    expect(first).toHaveAttribute('data-glass-glint', 'on');
    tap(first);
    expect(first).not.toHaveAttribute('data-glass-wave');
    rerender(content(true));
    expect(first.querySelector('.ds-glass-current')).toBeInTheDocument();
    tap(first);
    rerender(content(false));
    expect(first).not.toHaveAttribute('data-glass-wave');
    expect(first.querySelector('.ds-glass-current')).toBeNull();
    tap(second);
    expect(second).not.toHaveAttribute('data-glass-wave');
  });

  it('removes pending work and listeners on reduced motion, style changes and unmount', () => {
    const { rerender, unmount } = render(<DesktopCard title="Sample" cardStyle={material} />);
    const card = screen.getByRole('article', { name: 'Sample' });
    measure(card);
    pointer(card, 'pointermove');
    flush();
    media.matches = false;
    const onMotionChange = media.addEventListener.mock.calls[0]![1] as () => void;
    act(onMotionChange);
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('');
    expect(card.style.getPropertyValue('--ds-card-light-y')).toBe('');
    pointer(card, 'pointermove');
    expect(frame).toBeUndefined();
    media.matches = true;
    pointer(card, 'pointermove');
    rerender(<DesktopCard title="Sample" cardStyle="frosted" />);
    expect(frame).toBeUndefined();
    expect(card).not.toHaveAttribute('data-card-tilt');
    pointer(card, 'pointermove');
    expect(frame).toBeUndefined();
    expect(media.removeEventListener).toHaveBeenCalledWith('change', onMotionChange);
    rerender(<DesktopCard title="Sample" cardStyle={material} />);
    pointer(card, 'pointermove');
    unmount();
    expect(frame).toBeUndefined();
  });

  it('preserves forwarded article and headerless refs and an explicit frosted or solid surface', () => {
    const root = createRef<HTMLElement>();
    const header = createRef<HTMLElement>();
    render(
      <Desktop cardStyle={material}>
        <DesktopCard title="Sample" headerless ref={root} headerProps={{ ref: header }} />
        <DesktopCard title="Frosted" cardStyle="frosted" />
        <DesktopCard title="Solid" variant="solid" />
      </Desktop>,
    );
    expect(root.current).toBe(screen.getByRole('article', { name: 'Sample' }));
    expect(header.current).toBe(root.current);
    expect(screen.getByRole('article', { name: 'Frosted' })).not.toHaveAttribute('data-card-tilt');
    expect(screen.getByRole('article', { name: 'Solid' })).not.toHaveAttribute('data-card-tilt');
  });

  it('allows frosted overlay tilt and clears pointer work when it is disabled', () => {
    const view = render(<DesktopCard title="Overlay" variant="overlay" tilt><input defaultValue="Draft" /></DesktopCard>);
    const card = screen.getByRole('article');
    const input = screen.getByRole('textbox');
    measure(card);
    pointer(card, 'pointermove');
    flush();
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('100.00%');
    expect(card.style.getPropertyValue('--ds-card-tilt-x')).toBe('');
    view.rerender(<DesktopCard title="Overlay" variant="overlay" tilt={false}><input defaultValue="Draft" /></DesktopCard>);
    expect(card).not.toHaveAttribute('data-card-tilt');
    expect(card.style.getPropertyValue('--ds-card-light-x')).toBe('');
    expect(screen.getByRole('textbox')).toBe(input);
  });
});
