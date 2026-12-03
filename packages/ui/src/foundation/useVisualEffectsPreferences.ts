import { useEffect, useState } from 'react';

const queries = {
  reducedMotion: '(prefers-reduced-motion: reduce)',
  reducedTransparency: '(prefers-reduced-transparency: reduce)',
  increasedContrast: '(prefers-contrast: more)',
  forcedColors: '(forced-colors: active)',
} as const;

export interface VisualEffectsPreferences {
  reducedMotion: boolean;
  reducedTransparency: boolean;
  increasedContrast: boolean;
  forcedColors: boolean;
  /** CSS support only. GPU rendering availability cannot be inferred from this value. */
  backdropFilter: boolean;
}

function readPreferences(): VisualEffectsPreferences {
  const matches = (query: string) => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches;
  return {
    reducedMotion: matches(queries.reducedMotion),
    reducedTransparency: matches(queries.reducedTransparency),
    increasedContrast: matches(queries.increasedContrast),
    forcedColors: matches(queries.forcedColors),
    backdropFilter:
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')),
  };
}

/** Read browser capabilities and follow live accessibility preference changes without overriding them. */
export function useVisualEffectsPreferences(): VisualEffectsPreferences {
  const [preferences, setPreferences] = useState(readPreferences);
  useEffect(() => {
    const media = Object.values(queries).map((query) => window.matchMedia?.(query));
    const update = () => setPreferences(readPreferences());
    update();
    media.forEach((query) => query?.addEventListener?.('change', update));
    return () => media.forEach((query) => query?.removeEventListener?.('change', update));
  }, []);
  return preferences;
}
