import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useVisualEffectsPreferences } from './useVisualEffectsPreferences';

function mockEnvironment() {
  const media = new Map<
    string,
    { matches: boolean; addEventListener: ReturnType<typeof vi.fn>; removeEventListener: ReturnType<typeof vi.fn> }
  >();
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => {
      if (!media.has(query)) {
        media.set(query, { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
      }
      return media.get(query)!;
    }),
  );
  vi.stubGlobal('CSS', { supports: vi.fn((property: string) => property === 'backdrop-filter') });
  return media;
}

afterEach(() => vi.unstubAllGlobals());

describe('useVisualEffectsPreferences', () => {
  it('reads CSS capabilities and updates all preference flags when system settings change', () => {
    const media = mockEnvironment();
    const { result, unmount } = renderHook(useVisualEffectsPreferences);
    expect(result.current).toEqual({
      backdropFilter: true,
      reducedMotion: false,
      reducedTransparency: false,
      increasedContrast: false,
      forcedColors: false,
    });
    for (const query of media.values()) {
      act(() => {
        query.matches = true;
        query.addEventListener.mock.calls[0]![1]();
      });
    }
    expect(result.current).toEqual({
      backdropFilter: true,
      reducedMotion: true,
      reducedTransparency: true,
      increasedContrast: true,
      forcedColors: true,
    });
    const motion = media.get('(prefers-reduced-motion: reduce)')!;
    act(() => {
      motion.matches = false;
      motion.addEventListener.mock.calls[0]![1]();
    });
    expect(result.current.reducedMotion).toBe(false);
    unmount();
    for (const query of media.values()) {
      expect(query.removeEventListener).toHaveBeenCalledWith('change', query.addEventListener.mock.calls[0]![1]);
    }
  });

  it('recognizes prefixed blur support and remains usable when the detection APIs are absent', () => {
    mockEnvironment();
    vi.stubGlobal('CSS', { supports: vi.fn((property: string) => property === '-webkit-backdrop-filter') });
    const prefixed = renderHook(useVisualEffectsPreferences);
    expect(prefixed.result.current.backdropFilter).toBe(true);
    prefixed.unmount();
    vi.stubGlobal('CSS', undefined);
    vi.stubGlobal('matchMedia', undefined);
    const unsupported = renderHook(useVisualEffectsPreferences);
    expect(unsupported.result.current.backdropFilter).toBe(false);
    expect(unsupported.result.current.reducedMotion).toBe(false);
    unsupported.unmount();
  });
});
