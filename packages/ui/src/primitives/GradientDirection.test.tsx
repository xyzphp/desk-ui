import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { GradientDirection } from './GradientDirection';

it('switches endpoints and reverses a line instead of collapsing it', () => {
  const onChange = vi.fn();
  render(
    <GradientDirection
      value={['left', 'right']}
      onChange={onChange}
      background="transparent"
      labels={{
        direction: 'Direction',
        start: 'Start',
        end: 'End',
        points: {
          topLeft: 'NW',
          top: 'N',
          topRight: 'NE',
          right: 'E',
          bottomRight: 'SE',
          bottom: 'S',
          bottomLeft: 'SW',
          left: 'W',
        },
      }}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Start · E' }));
  expect(onChange).toHaveBeenCalledWith(['right', 'left']);
  fireEvent.click(screen.getByRole('button', { name: 'End · NW' }));
  expect(onChange).toHaveBeenLastCalledWith(['left', 'topLeft']);
});
