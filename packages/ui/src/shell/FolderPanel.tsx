import { useRef, type ComponentProps } from 'react';
import { useDesktop } from './Desktop';
import { panelRefraction, useGlassRefraction, withRefraction } from './useGlassRefraction';

/** Expanded app group; it shares the refracting edge of desktop widgets. Icon-sized groups stay plain. */
export function FolderPanel({ liquid, style, ...rest }: ComponentProps<'div'> & { liquid: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const { glassLens } = useDesktop();
  const refraction = useGlassRefraction(root, { ...panelRefraction, enabled: liquid && glassLens });
  return <div {...rest} ref={root} data-liquid-panel={liquid || undefined} style={withRefraction(style, refraction)} />;
}
