import { useRef, type ReactNode } from 'react';
import { WorkspaceModeSwitch, useGlassRefraction } from '@xyzos/desk-ui';

export { WorkspaceModeSwitch };

/** 文档站只负责承载桌面 / 后台模式胶囊，胶囊交互统一由组件库提供。 */
export function WorkspaceBar({
  children,
  fullscreen,
  floating = false,
}: {
  children: ReactNode;
  fullscreen: boolean;
  floating?: boolean;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const glass = useGlassRefraction(bar);
  const className = [
    'docs-mode-bar',
    floating && 'ds-glass-bar docs-workspace-mode-bar',
    floating && fullscreen && 'docs-fullscreen-bar',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div ref={bar} className={className} data-fullscreen={fullscreen || undefined} style={glass.style}>
      {children}
    </div>
  );
}
