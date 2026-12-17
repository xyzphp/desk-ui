import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSlidingIndicator } from './useSlidingIndicator';

function SegmentedSample({ value }: { value: 'a' | 'b' }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { indicatorRef } = useSlidingIndicator(containerRef, {
    selector: 'button[aria-pressed="true"]',
    axis: 'both',
    deps: [value],
  });
  return (
    <div ref={containerRef} data-box="container">
      <span ref={indicatorRef} data-testid="indicator" />
      <button type="button" data-box="a" aria-pressed={value === 'a'}>
        A
      </button>
      <button type="button" data-box="b" aria-pressed={value === 'b'}>
        B
      </button>
    </div>
  );
}

function rect(left: number, width: number): DOMRect {
  return {
    left,
    top: 2,
    width,
    height: 20,
    right: left + width,
    bottom: 22,
    x: left,
    y: 2,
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
      if (box === 'container') return rect(0, 120);
      if (box === 'a') return rect(2, 48);
      if (box === 'b') return rect(54, 64);
      return rect(0, 0);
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
});
