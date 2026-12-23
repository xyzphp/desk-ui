import { act, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Desktop, desktopGlassMaterial, resolveDesktopCardStyle, useDesktop, wallpaperScrim } from './Desktop';
import { DesktopCard, DesktopCardToolbar } from './DesktopCard';

function MaterialProbe() {
  const { cardStyle } = useDesktop();
  return <span data-testid="material">{cardStyle}</span>;
}

describe('Desktop material availability', () => {
  it('updates wallpaper dimming, preserves host styles and removes the override when omitted', async () => {
    const { container, rerender } = render(<Desktop wallpaperDim={10} style={{ height: 240 }} />);
    const desktop = container.firstElementChild as HTMLElement;
    expect(desktop.style.getPropertyValue('--ds-wallpaper-scrim')).toBe(wallpaperScrim(10, false));
    expect(desktop.style.height).toBe('240px');
    expect(desktop).not.toHaveAttribute('wallpaperDim');
    rerender(<Desktop wallpaperDim={0} />);
    expect(desktop.style.getPropertyValue('--ds-wallpaper-scrim')).toBe(wallpaperScrim(0, false));
    rerender(<Desktop wallpaperDim={25} data-theme="dark" />);
    await waitFor(() => expect(desktop.style.getPropertyValue('--ds-wallpaper-scrim')).toBe('transparent'));
    rerender(<Desktop />);
    expect(desktop.style.getPropertyValue('--ds-wallpaper-scrim')).toBe('');
  });

  it('bounds wallpaper dimming, defaults invalid values to 10% and leaves dark wallpapers transparent', () => {
    expect(wallpaperScrim(-1, false)).toBe(wallpaperScrim(0, false));
    expect(wallpaperScrim(150, false)).toBe(wallpaperScrim(100, false));
    expect(wallpaperScrim(Number.NaN, false)).toBe(wallpaperScrim(10, false));
    expect(wallpaperScrim(Number.POSITIVE_INFINITY, false)).toBe(wallpaperScrim(10, false));
    expect(wallpaperScrim(100, true)).toBe('transparent');
  });

  it('scopes enhanced wallpaper contrast to the requested desktop and permits returning to standard', () => {
    const { container, rerender } = render(
      <Desktop wallpaperContrast="enhanced">
        <Desktop />
      </Desktop>,
    );
    const desktops = container.querySelectorAll('.ds-desktop');
    expect(desktops[0]).toHaveAttribute('data-wallpaper-contrast', 'enhanced');
    expect(desktops[1]).not.toHaveAttribute('data-wallpaper-contrast');
    rerender(<Desktop wallpaperContrast="standard" />);
    expect(container.firstElementChild).not.toHaveAttribute('data-wallpaper-contrast');
  });

  it.each(['liquid', 'clear'] as const)('keeps %s on liquid glass across theme changes', async (preferred) => {
    const root = createRef<HTMLDivElement>();
    render(
      <Desktop ref={root} data-theme="dark" cardStyle={preferred}>
        <MaterialProbe />
        <DesktopCard title="Draft">
          <input aria-label="Draft input" defaultValue="Keep this" />
        </DesktopCard>
        <DesktopCardToolbar title="Tools" />
      </Desktop>,
    );
    const input = screen.getByRole('textbox');
    expect(screen.getByTestId('material')).toHaveTextContent('liquid');
    act(() => {
      root.current!.dataset.theme = 'light';
    });
    await waitFor(() => expect(root.current).toHaveAttribute('data-card-style', 'frosted'));
    expect(screen.getByTestId('material')).toHaveTextContent('liquid');
    expect(screen.getByRole('article', { name: 'Draft' })).toHaveAttribute('data-card-tilt', 'true');
    expect(root.current!.querySelector('.ds-desktop-card-toolbar')).toHaveAttribute('data-card-material', 'frosted');
    act(() => {
      root.current!.dataset.theme = 'dark';
    });
    await waitFor(() => expect(root.current).toHaveAttribute('data-card-style', 'liquid'));
    expect(screen.getByRole('textbox')).toBe(input);
    expect(input).toHaveValue('Keep this');
  });

  it('resolves standalone cards at the nearest theme boundary and follows boundary removal', async () => {
    const boundary = createRef<HTMLDivElement>();
    render(
      <div data-theme="dark">
        <div ref={boundary} data-theme="light">
          <DesktopCard title="Standalone" cardStyle="clear" />
          <DesktopCardToolbar title="Standalone tools" cardStyle="liquid" />
        </div>
      </div>,
    );
    const card = screen.getByRole('article');
    expect(card).toHaveAttribute('data-card-style', 'frosted');
    act(() => {
      delete boundary.current!.dataset.theme;
    });
    await waitFor(() => expect(card).toHaveAttribute('data-card-style', 'liquid'));
    expect(boundary.current!.querySelector('.ds-desktop-card-toolbar')).toHaveAttribute('data-card-material', 'liquid');
    expect(resolveDesktopCardStyle('clear', false)).toBe('liquid');
  });

  it('maps legacy refractive glass to liquid glass in both themes', async () => {
    const content = (theme: 'light' | 'dark') => (
      <Desktop data-theme={theme} cardStyle="refractive">
        <MaterialProbe />
        <DesktopCard title="Glass" />
      </Desktop>
    );
    const view = render(content('light'));
    const root = view.container.querySelector('.ds-desktop')!;
    const card = screen.getByRole('article');
    expect(screen.getByTestId('material')).toHaveTextContent('liquid');
    expect(root).toHaveAttribute('data-card-style', 'frosted');
    expect(root).toHaveAttribute('data-liquid-glass', 'true');
    expect(root).toHaveAttribute('data-glass-flat', 'true');
    expect(card).toHaveAttribute('data-card-material', 'frosted');
    expect(card).toHaveAttribute('data-liquid-panel', 'true');
    expect(card).toHaveAttribute('data-card-tilt', 'true');
    expect(card.style.backdropFilter).toBe('');
    view.rerender(content('dark'));
    await waitFor(() => expect(root).toHaveAttribute('data-card-style', 'liquid'));
    expect(card).toHaveAttribute('data-card-material', 'liquid');
    expect(card).toHaveAttribute('data-liquid-panel', 'true');
    expect(resolveDesktopCardStyle('refractive', false)).toBe('liquid');
    expect(desktopGlassMaterial('refractive', false)).toBe('frosted');
    expect(desktopGlassMaterial('refractive', true)).toBe('liquid');
    expect(desktopGlassMaterial('clear', false)).toBe('frosted');
    expect(desktopGlassMaterial('clear', true)).toBe('liquid');
  });
});
