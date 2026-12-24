import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RollingNumber } from './RollingNumber';

describe('RollingNumber', () => {
  it('preserves full text content and only animates changed digits after initial render', () => {
    const { container, rerender } = render(<RollingNumber value="18:36:19" data-testid="clock" />);
    expect(screen.getByTestId('clock')).toHaveTextContent('18:36:19');
    expect(container.querySelectorAll('.ds-rolling-digit.is-rolling')).toHaveLength(0);

    rerender(<RollingNumber value="18:36:20" data-testid="clock" />);
    expect(screen.getByTestId('clock')).toHaveTextContent('18:36:20');
    const rolling = Array.from(container.querySelectorAll('.ds-rolling-digit.is-rolling')).map(
      (node) => node.textContent,
    );
    expect(rolling).toEqual(['2', '0']);
  });

  it('compares digits by place, so an extra digit does not shift the others', () => {
    const { container, rerender } = render(<RollingNumber value={19} />);
    const rolling = () =>
      Array.from(container.querySelectorAll('.is-rolling')).map((node) => ({
        digit: node.textContent,
        down: node.classList.contains('is-down'),
      }));
    rerender(<RollingNumber value={119} />);
    expect(rolling()).toEqual([{ digit: '1', down: false }]);
    expect(container.querySelectorAll('.ds-rolling-slot.is-new')).toHaveLength(1);
    rerender(<RollingNumber value={18} />);
    expect(rolling()).toEqual([{ digit: '8', down: true }]);
    rerender(<RollingNumber value="3/18" />);
    expect(rolling()).toEqual([{ digit: '3', down: false }]);
    rerender(<RollingNumber value="2/18" disabled />);
    expect(rolling()).toEqual([]);
    expect(container).toHaveTextContent('2/18');
  });

  it('keeps decimals aligned to the point and ignores separators when choosing the direction', () => {
    const { container, rerender } = render(<RollingNumber value="1,000.5" />);
    rerender(<RollingNumber value="999.52" />);
    const nodes = Array.from(container.querySelectorAll('.is-rolling'));
    expect(nodes.map((node) => node.textContent).join('')).toBe('9992');
    expect(nodes.every((node) => node.classList.contains('is-down'))).toBe(true);
  });
});
