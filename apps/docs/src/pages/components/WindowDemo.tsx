import { useEffect, useRef, useState } from 'react';
import {
  Button, DesktopArea, Inline, Window, WindowPageTabs, WindowTitlebar, WindowUpdateAction,
  type WindowGeometry, type WindowTile,
} from '@xyzos/desk-ui';
import { usePreviewWidth } from './usePreviewWidth';

export function WindowUpdateDemo() {
  const [installed, setInstalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => {
      setCurrent(installed);
      setInstalled(true);
      setBusy(false);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [busy, installed]);
  const state = busy ? 'busy' : installed ? 'idle' : 'available';
  const label = busy ? '正在检查更新…' : installed ? '检查更新' : '更新到 v2.0.0';
  return (
    <>
      <WindowTitlebar
        controls={[]}
        title={installed ? '示例 v2.0.0' : '示例 v1.0.0'}
        actions={<WindowUpdateAction state={state} label={label} onClick={() => setBusy(true)} />}
      />
      {current && <span role="status">当前没有可用更新</span>}
    </>
  );
}

export function WindowTabsDemo() {
  const { ref, width } = usePreviewWidth<HTMLElement>();
  const [current, select] = useState('all');
  const [pages, setPages] = useState([
    { id: 'all', label: '全部' },
    { id: 'recent', label: '最近浏览' },
    { id: 'saved', label: '收藏' },
  ]);
  return (
    <DesktopArea ref={ref}>
      <Window title="资料库" maximized={width < 512} geometry={{ x: 16, y: 12, width: 480, height: 192 }}>
        <WindowPageTabs
          items={pages}
          value={current}
          onChange={select}
          onCloseOthers={
            pages.length > 1
              ? (id) => {
                  select(id);
                  setPages(pages.filter((page) => page.id === id));
                }
              : undefined
          }
          onReorder={(ids) => setPages(ids.map((id) => pages.find((page) => page.id === id)!))}
          onClose={
            pages.length > 1
              ? (id) => {
                  const rest = pages.filter((page) => page.id !== id);
                  setPages(rest);
                  if (current === id) select(rest[0]!.id);
                }
              : undefined
          }
        />
        <div style={{ padding: 16 }}>{pages.find((page) => page.id === current)?.label}</div>
      </Window>
    </DesktopArea>
  );
}

export function WindowDemo() {
  const { ref, width } = usePreviewWidth<HTMLElement>();
  const restore = useRef<HTMLButtonElement>(null);
  const [minimized, setMinimized] = useState(false);
  const [geometry, setGeometry] = useState<WindowGeometry>({ x: 28, y: 14, width: 420, height: 250 });
  const [maximized, setMaximized] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [tile, setTile] = useState<WindowTile>();
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<{ geometry: WindowGeometry; maximized: boolean; tile?: WindowTile }>();
  const visibleWidth = Math.min(width, geometry.width);
  const visibleX = Math.max(0, Math.min(geometry.x, width - visibleWidth));
  return (
    <DesktopArea ref={ref}>
      {open && (
        <Button
          ref={restore}
          size="sm"
          style={{ position: 'absolute', bottom: 8, right: 8 }}
          onClick={() => setMinimized(false)}
          disabled={!minimized}
        >
          还原窗口
        </Button>
      )}
      {open ? (
        <Window
          title="示例窗口"
          geometry={{ ...geometry, x: visibleX, width: visibleWidth }}
          onGeometryChange={setGeometry}
          maximized={maximized}
          embedded={fullscreen}
          onEnterFullscreen={() => setFullscreen(true)}
          minimized={minimized}
          onMinimize={() => setMinimized(true)}
          minimizeTarget={() => {
            const rect = restore.current?.getBoundingClientRect();
            if (rect) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
          }}
          tile={tile}
          onTileChange={(side) => {
            setTile(side);
            setMaximized(false);
          }}
          onToggleMaximize={() => {
            setTile(undefined);
            setMaximized((v) => !v);
          }}
          onClose={() => setOpen(false)}
          minWidth={Math.min(280, width)}
          minHeight={160}
        >
          <div style={{ padding: 16, color: 'var(--text)' }}>
            <p>拖动标题栏移动，拖动边缘缩放，双击标题栏最大化。</p>
            <Inline>
              {fullscreen && (
                <Button size="sm" onClick={() => setFullscreen(false)}>
                  退出全屏
                </Button>
              )}
              <Button size="sm" onClick={() => setSaved({ geometry: { ...geometry }, maximized, tile })}>
                记录示例布局
              </Button>
              <Button
                size="sm"
                disabled={!saved}
                onClick={() => {
                  if (!saved) return;
                  setGeometry(saved.geometry);
                  setMaximized(saved.maximized);
                  setTile(saved.tile);
                }}
              >
                恢复示例布局
              </Button>
            </Inline>
          </div>
        </Window>
      ) : (
        <Button style={{ margin: 16 }} onClick={() => setOpen(true)}>
          重新打开窗口
        </Button>
      )}
    </DesktopArea>
  );
}
