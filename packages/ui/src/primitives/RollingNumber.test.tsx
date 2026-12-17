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
});
