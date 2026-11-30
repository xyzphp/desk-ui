import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CountdownProgress } from './CountdownProgress';

describe('CountdownProgress', () => {
  it('uses the real period and clamps expired values to zero', () => {
    const { rerender } = render(
      <CountdownProgress label="Next update" remaining={23000} duration={45000} valueText="00:23" />,
    );
    const progress = screen.getByRole('progressbar', { name: 'Next update' });
    expect(progress).toHaveAttribute('aria-valuenow', '23000');
    expect(progress).toHaveAttribute('aria-valuemax', '45000');
    expect(progress).toHaveAttribute('aria-valuetext', '00:23');
    rerender(<CountdownProgress label="Next update" remaining={-20} duration={45000} valueText="Updating" />);
    expect(progress).toHaveAttribute('aria-valuenow', '0');
    expect(screen.getByText('Updating')).toHaveAttribute('aria-live', 'off');
  });
});
