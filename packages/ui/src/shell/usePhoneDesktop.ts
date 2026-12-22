import { useSyncExternalStore } from 'react';

const query = '(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 500px) and (max-width: 1024px)';

function subscribe(notify: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener?.('change', notify);
  return () => media?.removeEventListener?.('change', notify);
}

function isPhone() {
  // Keep phone layout when rotating the device or connecting a pointer.
  return /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(window.navigator.userAgent) ||
    Boolean(window.matchMedia?.(query).matches);
}

export function usePhoneDesktop() {
  return useSyncExternalStore(subscribe, isPhone, () => false);
}
