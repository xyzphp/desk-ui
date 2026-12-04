import { useLayoutEffect, useState, type RefObject } from 'react';

/** Reads the nearest theme boundary before paint and follows theme attributes added or removed on ancestors. */
export function useElementDark(root: RefObject<HTMLElement | null>) {
  const [dark, setDark] = useState<boolean>();
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const read = () => setDark(element.closest('[data-theme]')?.getAttribute('data-theme') === 'dark');
    read();
    const view = element.ownerDocument.defaultView;
    if (!view?.MutationObserver) return;
    const observer = new view.MutationObserver(read);
    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ['data-theme'] });
    }
    return () => observer.disconnect();
  }, [root]);
  return dark;
}
