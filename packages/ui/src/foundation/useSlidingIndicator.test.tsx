import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSlidingIndicator } from './useSlidingIndicator';

function SegmentedSample({ value, initialSelector }: { value: 'a' | 'b'; initialSelector?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { indicatorRef } = useSlidingIndicator(containerRef, {
    selector: 'button[aria-pressed="true"]',
    initialSelector,
    axis: 'both',
    deps: [value],
  });
  return (
    <div ref={containerRef} data-box="container">
      <span ref={indicatorRef} data-testid="indicator" />
      <button type="button" data-box="a" data-item="a" aria-pressed={value === 'a'}>
        A
      </button>
      <button type="button" data-box="b" data-item="b" aria-pressed={value === 'b'}>
        B
      </button>
    </div>
  );
}

function rect(left: number, width: number, top = 2): DOMRect {
  return {
    left,
    top,
    width,
    height: 20,
    right: left + width,
    bottom: top + 20,
    x: left,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

describe('useSlidingIndicator', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const box = this.dataset.box;
      if (box === 'container') return rect(0, 120, 0);
      if (box === 'a') return rect(2, 48);
      if (box === 'b') return rect(54, 64);
      return rect(0, 0, 0);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('plays elastic WAAPI animation when switching and does not self-cancel on MutationObserver flush', async () => {
    const cancel = vi.fn();
    const animate = vi.fn(() => ({ cancel, onfinish: null, oncancel: null }) as unknown as Animation);

    const { rerender } = render(<SegmentedSample value="a" />);
    const indicator = screen.getByTestId('indicator');
    indicator.animate = animate;

    rerender(<SegmentedSample value="b" />);

    expect(animate).toHaveBeenCalledTimes(1);
    // Allow MutationObserver microtask for the aria-pressed mutation to drain.
    await Promise.resolve();
    expect(cancel).not.toHaveBeenCalled();
  });

  it('plays elastic WAAPI animation on initial mount when initialSelector matches a different item', () => {
    const animate = vi.fn(() => ({ cancel: vi.fn(), onfinish: null, oncancel: null }) as unknown as Animation);
    const originalAnimate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = animate;
    try {
      render(<SegmentedSample value="b" initialSelector='button[data-item="a"]' />);
      expect(animate).toHaveBeenCalledTimes(1);
      const frames = (animate.mock.calls[0] as unknown as [Keyframe[]])[0];
      expect(frames[0]?.transform).toBe('translate3d(2px, 2px, 0)');
      expect(frames[frames.length - 1]?.transform).toBe('translate3d(54px, 2px, 0)');
    } finally {
      HTMLElement.prototype.animate = originalAnimate;
    }
  });

  it('skips initialSelector animation when prefers-reduced-motion is enabled', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const animate = vi.fn(() => ({ cancel: vi.fn(), onfinish: null, oncancel: null }) as unknown as Animation);
    const originalAnimate = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = animate;
    try {
      render(<SegmentedSample value="b" initialSelector='button[data-item="a"]' />);
      expect(animate).not.toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.animate = originalAnimate;
    }
  });
});
