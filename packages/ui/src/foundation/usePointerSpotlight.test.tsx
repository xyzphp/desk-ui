import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePointerSpotlight } from './usePointerSpotlight';

function SpotlightBox({ enabled = true }: { enabled?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  usePointerSpotlight(ref, enabled);
  return (
    <div ref={ref} data-testid="box">
      Spotlight target
    </div>
  );
}

function pointer(target: HTMLElement, type: string, x = 80, y = 40, pointerType = 'mouse', buttons = 0) {
  const event = new Event(type, { bubbles: true });
  Object.assign(event, { pointerType, buttons, clientX: x, clientY: y });
  fireEvent(target, event);
}

describe('usePointerSpotlight', () => {
  let frame: FrameRequestCallback | undefined;
  let media: {
    matches: boolean;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };

  const flush = () =>
    act(() => {
      const cb = frame;
      frame = undefined;
      cb?.(0);
    });

  beforeEach(() => {
    frame = undefined;
    media = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', () => media);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frame = cb;
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      frame = undefined;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('tracks mouse coordinates relative to the element and cleans up on leave', () => {
    render(<SpotlightBox />);
    const box = screen.getByTestId('box');
    vi.spyOn(box, 'getBoundingClientRect').mockReturnValue({
      left: 20,
      top: 10,
      width: 200,
      height: 100,
      right: 220,
      bottom: 110,
      x: 20,
      y: 10,
      toJSON: () => ({}),
    });

    pointer(box, 'pointermove', 120, 60);
    flush();
    expect(box).toHaveAttribute('data-spotlight-active', 'true');
    expect(box.style.getPropertyValue('--ds-spot-x')).toBe('100.0px');
    expect(box.style.getPropertyValue('--ds-spot-y')).toBe('50.0px');

    pointer(box, 'pointerleave');
    expect(box).not.toHaveAttribute('data-spotlight-active');
    expect(box.style.getPropertyValue('--ds-spot-x')).toBe('');
    expect(box.style.getPropertyValue('--ds-spot-y')).toBe('');
  });

  it('stays inactive when reduced motion is preferred or disabled', () => {
    media.matches = false;
    render(<SpotlightBox />);
    const box = screen.getByTestId('box');
    pointer(box, 'pointermove', 50, 50);
    flush();
    expect(box).not.toHaveAttribute('data-spotlight-active');
  });
});
