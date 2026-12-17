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
    <div ref={containerRef}>
      <span ref={indicatorRef} data-testid="indicator" />
      <button type="button" aria-pressed={value === 'a'}>
        A
      </button>
      <button type="button" aria-pressed={value === 'b'}>
        B
      </button>
    </div>
  );
}

function mockBox(el: HTMLElement, left: number, width: number) {
  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
    left,
    top: 2,
    width,
    height: 20,
    right: left + width,
    bottom: 22,
    x: left,
    y: 2,
    toJSON: () => ({}),
  });
}

describe('useSlidingIndicator', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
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
    const [btnA, btnB] = screen.getAllByRole('button');
    mockBox(indicator.parentElement!, 0, 120);
    mockBox(btnA!, 2, 48);
    mockBox(btnB!, 54, 64);

    // Trigger initial measurement then switch to B.
    rerender(<SegmentedSample value="a" />);
    rerender(<SegmentedSample value="b" />);

    expect(animate).toHaveBeenCalledTimes(1);
    // Allow MutationObserver microtask for the aria-pressed mutation to drain.
    await Promise.resolve();
    expect(cancel).not.toHaveBeenCalled();
  });
});
