import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '../foundation/ConfigProvider';
import { enUS } from '../foundation/localeEnUS';
import { ExpiringValue } from './ExpiringValue';

describe('ExpiringValue', () => {
  it('toggles concealment independently of value rollovers and copies the unmasked value', async () => {
    const copy = vi.fn();
    const { rerender } = render(
      <ExpiringValue
        label="Sample"
        value="246810"
        displayValue="246 810"
        revealable
        remainingMs={23000}
        durationMs={30000}
        onCopy={copy}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '隐藏验证码' }));
    expect(screen.queryByText('246 810')).toBeNull();
    expect(screen.getByRole('button', { name: '显示验证码' })).toHaveAttribute('aria-pressed', 'true');
    rerender(
      <ExpiringValue
        label="Sample"
        value="135790"
        displayValue="135 790"
        revealable
        remainingMs={29000}
        durationMs={30000}
        onCopy={copy}
      />,
    );
    expect(screen.queryByText('135 790')).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: '复制 Sample' })[1]!);
    await waitFor(() => expect(copy).toHaveBeenCalledExactlyOnceWith('135790'));
    fireEvent.click(screen.getByRole('button', { name: '显示验证码' }));
    expect(screen.getByText('135 790')).toBeVisible();
  });

  it('keeps controlled concealment until the caller accepts the change', () => {
    const change = vi.fn();
    const { rerender } = render(
      <ExpiringValue
        label="Sample"
        value="246810"
        revealable
        hidden
        remainingMs={23000}
        durationMs={30000}
        onCopy={vi.fn()}
        onHiddenChange={change}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '显示验证码' }));
    expect(change).toHaveBeenCalledExactlyOnceWith(false);
    expect(screen.queryByText('246810')).toBeNull();
    rerender(
      <ExpiringValue
        label="Sample"
        value="246810"
        revealable
        hidden={false}
        remainingMs={23000}
        durationMs={30000}
        onCopy={vi.fn()}
        onHiddenChange={change}
      />,
    );
    expect(screen.getByText('246810')).toBeVisible();
  });
  it('copies the original value from both buttons and shares feedback', async () => {
    const copy = vi.fn();
    render(
      <ConfigProvider labels={enUS}>
        <ExpiringValue
          label="Sample"
          value="246810"
          displayValue="246 810"
          remainingMs={23000}
          durationMs={30000}
          onCopy={copy}
        />
      </ConfigProvider>,
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy Sample' })[0]!);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'));
    expect(copy).toHaveBeenCalledExactlyOnceWith('246810');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeEnabled();
  });

  it('clears feedback after rollover and disables copying on expiry', async () => {
    const copy = vi.fn();
    const { rerender } = render(
      <ExpiringValue label="Sample" value="246810" remainingMs={3000} durationMs={30000} onCopy={copy} />,
    );
    fireEvent.click(screen.getAllByRole('button')[0]!);
    await waitFor(() => expect(screen.getByRole('status')).not.toBeEmptyDOMElement());
    rerender(<ExpiringValue label="Sample" value="135790" remainingMs={0} durationMs={30000} onCopy={copy} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
    expect(screen.queryByText('135790')).toBeNull();
  });

  it('conceals the visual value and makes failure available for retry', async () => {
    const copy = vi.fn(() => Promise.reject(new Error('Unavailable')));
    render(
      <ExpiringValue
        label="Sample"
        value="246810"
        displayValue="246 810"
        hidden
        remainingMs={23000}
        durationMs={30000}
        onCopy={copy}
      />,
    );
    expect(screen.queryByText('246 810')).toBeNull();
    fireEvent.click(screen.getAllByRole('button')[1]!);
    await waitFor(() => expect(screen.getByRole('alert')).not.toBeEmptyDOMElement());
    expect(copy).toHaveBeenCalledExactlyOnceWith('246810');
    expect(screen.getAllByRole('button')[1]).toBeEnabled();
  });
});
