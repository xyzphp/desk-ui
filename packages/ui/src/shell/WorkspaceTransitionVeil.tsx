import type { CSSProperties } from 'react';

export interface WorkspaceTransitionVeilProps {
  /** 过渡方向：目前离开后台返回桌面/窗口时渲染柔化幕布，进入后台由 AdminLayout 自身入场承担。 */
  kind?: 'to-admin' | 'from-admin';
  /** 离开后台前的侧栏宽度（CSS 长度，如 `76px`、`208px`）。 */
  sidebarWidth?: string;
  /** 离开后台前的顶栏总高度（CSS 长度，如 `86px`、`48px`）。 */
  headerHeight?: string;
}

/** 桌面与后台模式切换共用的柔化过渡幕布，避免纯色硬切闪烁。 */
export function WorkspaceTransitionVeil({ kind, sidebarWidth, headerHeight }: WorkspaceTransitionVeilProps) {
  if (kind !== 'from-admin') return null;
  return (
    <div
      className="ds-mode-veil"
      aria-hidden="true"
      style={
        {
          '--ds-veil-sidebar-w': sidebarWidth,
          '--ds-veil-header-h': headerHeight,
        } as CSSProperties
      }
    />
  );
}
