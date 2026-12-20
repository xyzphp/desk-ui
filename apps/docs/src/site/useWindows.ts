import { useCallback, useState } from 'react';
import type { WindowGeometry, WindowMotionOrigin, WindowTile } from '@xyzos/desk-ui';

export interface DocWindow {
  /** 一个分类对应一个窗口（单例）。 */
  id: string;
  pageId: string;
  tabs: string[];
  revision: number;
  geometry: WindowGeometry;
  origin?: WindowMotionOrigin;
  z: number;
  minimized: boolean;
  minimizedByDesktop: boolean;
  maximized: boolean;
  tile?: WindowTile;
  fullscreen: boolean;
}

const WIDTH = 1100;
const HEIGHT = 720;
const NARROW = 700;

function initialGeometry(count: number): WindowGeometry {
  const areaWidth = window.innerWidth;
  const areaHeight = window.innerHeight - 100;
  const width = Math.min(WIDTH, Math.max(360, areaWidth - 40));
  const height = Math.min(HEIGHT, Math.max(240, areaHeight - 40));
  const offset = (count % 6) * 26;
  return {
    x: Math.max(10, Math.min(areaWidth - width - 10, (areaWidth - width) / 2 + offset - 60)),
    y: Math.max(10, Math.min(areaHeight - height - 10, (areaHeight - height) / 2 + offset - 30)),
    width,
    height,
  };
}

export function topWindow(windows: DocWindow[]) {
  return windows.reduce<DocWindow | undefined>((top, win) => (!top || win.z > top.z ? win : top), undefined);
}

export function motionOrigin(element?: Element | null): WindowMotionOrigin | undefined {
  const rect = element?.getBoundingClientRect();
  if (!rect?.width || !rect.height) return;
  return {
    x: rect.left + rect.width / 2,
    y: Math.min(window.innerHeight, rect.top + rect.height / 2),
    width: rect.width,
    height: rect.height,
  };
}

/** Keep stacking order independent of the admin tab order and the desktop's saved layout. */
export function useWindows() {
  const [windows, setWindows] = useState<DocWindow[]>([]);
  const desktopWindows = windows.filter((win) => !win.fullscreen);
  const active = topWindow(desktopWindows.filter((win) => !win.minimized));
  const canToggleDesktop = !!active || desktopWindows.some((win) => win.minimizedByDesktop);

  const open = useCallback((id: string, pageId: string, origin?: WindowMotionOrigin) => {
    setWindows((current) => {
      const z = (topWindow(current)?.z ?? 0) + 1;
      const existing = current.find((win) => win.id === id);
      if (existing) {
        const tabs = existing.tabs.includes(pageId) ? existing.tabs : [...existing.tabs, pageId];
        return current.map((win) =>
          win.id === id ? { ...win, pageId, tabs, z, minimized: false, minimizedByDesktop: false } : win,
        );
      }
      return [...current, {
        id, pageId, tabs: [pageId], revision: 0, geometry: initialGeometry(current.length), origin, z,
        minimized: false, minimizedByDesktop: false, maximized: window.innerWidth < NARROW, fullscreen: false,
      }];
    });
  }, []);

  function update(id: string, patch: Partial<DocWindow>) {
    setWindows((current) => current.map((win) => (win.id === id ? { ...win, ...patch } : win)));
  }

  function focus(id: string) {
    setWindows((current) => {
      const target = current.find((win) => win.id === id);
      if (!target || (!target.minimized && target.z === (topWindow(current)?.z ?? 0))) return current;
      const z = (topWindow(current)?.z ?? 0) + 1;
      return current.map((win) => (win.id === id ? { ...win, z, minimized: false, minimizedByDesktop: false } : win));
    });
  }

  function toggleDesktop() {
    setWindows((current) => {
      const hide = current.some((win) => !win.fullscreen && !win.minimized);
      return current.map((win) => {
        if (win.fullscreen || (hide ? win.minimized : !win.minimizedByDesktop)) return win;
        return { ...win, minimized: hide, minimizedByDesktop: hide };
      });
    });
  }

  function refresh(id: string) {
    setWindows((current) => current.map((win) => (win.id === id ? { ...win, revision: win.revision + 1 } : win)));
  }

  function reorder(ids: string[]) {
    setWindows((current) => ids.map((id) => current.find((win) => win.id === id)!));
  }

  return {
    windows, active, activeId: active?.id ?? null, canToggleDesktop, toggleDesktop, open, focus, update, refresh, reorder,
    move: (id: string, geometry: WindowGeometry) => update(id, { geometry }),
    setPage: (id: string, pageId: string) =>
      setWindows((current) =>
        current.map((win) =>
          win.id === id
            ? { ...win, pageId, tabs: win.tabs.includes(pageId) ? win.tabs : [...win.tabs, pageId] }
            : win,
        ),
      ),
    closeTab: (id: string, pageId: string) =>
      setWindows((current) =>
        current.map((win) => {
          if (win.id !== id || win.tabs.length < 2) return win;
          const index = win.tabs.indexOf(pageId);
          if (index < 0) return win;
          const tabs = win.tabs.filter((tab) => tab !== pageId);
          const nextPageId = win.pageId === pageId ? tabs[Math.min(index, tabs.length - 1)]! : win.pageId;
          return { ...win, tabs, pageId: nextPageId };
        }),
      ),
    closeOtherTabs: (id: string, pageId: string) =>
      setWindows((current) =>
        current.map((win) => (win.id === id && win.tabs.includes(pageId) ? { ...win, tabs: [pageId], pageId } : win)),
      ),
    reorderTabs: (id: string, tabs: string[]) =>
      setWindows((current) => current.map((win) => (win.id === id ? { ...win, tabs } : win))),
    setFullscreen: (id: string, fullscreen: boolean) =>
      setWindows((current) => current.map((win) => (win.id === id ? { ...win, fullscreen } : win))),
    toggleMaximize: (id: string) => update(id, {
      maximized: !windows.find((win) => win.id === id)?.maximized,
      tile: undefined,
    }),
    minimize: (id: string) => update(id, { minimized: true, minimizedByDesktop: false }),
    close: (id: string) => setWindows((current) => current.filter((win) => win.id !== id)),
    closeOthers: (id: string) => setWindows((current) => current.filter((win) => win.id === id)),
    closeAll: () => setWindows([]),
  };
}
