import { DesktopPadGrid } from '../../site/DesktopPadGrid';
import type { DesktopPadGroup } from '../../site/usePreferences';
import { usePageMenu } from '../../site/usePageMenu';
import { docsMessages } from '../../site/locale';
import { useEffect, useState } from 'react';
import {
  appGradients,
  ClockCard,
  clockZoneInfo,
  ContextMenu,
  ContextMenuItem,
  Desktop,
  GroupedDesktopGrid,
  useMessages,
  useLocale,
  type DesktopAppGroup,
  usePhoneDesktop,
  type DesktopPageLayout,
  Button,
  Inline,
  SegmentedControl,
  Stack,
  Switch,
  type GridPlacement,
  type DesktopIconGridItem,
  type DesktopIconPlacementMode,
  type SegmentedOption,
} from '@xyzos/desk-ui';

const items: DesktopIconGridItem[] = [
  { id: 'notes', label: '备忘录', app: { icon: 'sticky-note', color: appGradients.orange, brightness: 0.75 } },
  { id: 'files', label: '文件', app: { icon: 'folder', color: appGradients.blue, strokeWidth: 1.5 } },
  { id: 'settings', label: '设置', app: { icon: 'settings', color: appGradients.slate } },
];
const placementOptions: SegmentedOption<DesktopIconPlacementMode>[] = [
  { value: 'grid', label: '网格对齐' },
  { value: 'free', label: '自由摆放' },
];
function GridClock({ phone, width, height }: { phone: boolean; width: number; height: number }) {
  const locale = useLocale();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => {
      if (!document.hidden) setNow(new Date());
    };
    const timer = window.setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  const zone = 'Asia/Shanghai';
  const title = clockZoneInfo(zone, now, locale).label;
  return <div className={phone || width === 2 ? 'ds-phone-clock' : undefined} style={{ height: '100%' }}>
    <ClockCard headerless compact={width !== 3 || height !== 2} analog={width !== 2 || height !== 1}
      title={title} timeZone={zone} locale={locale} now={now} style={{ height: '100%' }} />
  </div>;
}

function useClock(phone = false): DesktopIconGridItem {
  const [size, setSize] = useState({ width: 2, height: 2 });
  return {
    id: 'clock', label: '时钟', kind: 'widget', ...size,
    resize: {
      label: '调整尺寸',
      sizes: [{ cols: 2, rows: 1 }, { cols: 3, rows: 1 }, { cols: 2, rows: 2 }, { cols: 3, rows: 2 }],
      onChange: (width, height) => setSize({ width, height }),
    },
    content: <GridClock phone={phone} {...size} />,
  };
}
export function DesktopIconGridDemo() {
  const [groups, setGroups] = useState<DesktopAppGroup[]>([]);
  const labels = useMessages(docsMessages).docs.menu.folder;
  const clock = useClock();
  const [placementMode, setPlacementMode] = useState<DesktopIconPlacementMode>('grid');
  const [autoArrange, setAutoArrange] = useState(false);
  const [layout, setLayout] = useState<GridPlacement[]>([
    { id: 'notes', column: 0, row: 0 },
    { id: 'files', column: 1, row: 0 },
    { id: 'settings', column: 0, row: 1 },
  ]);
  const [selected, setSelected] = useState<string[]>(['notes', 'files']);
  const [opened, setOpened] = useState('');
  const [menu, setMenu] = useState<{ x: number; y: number; label: string }>();
  return (
    <Stack gap="md">
      <SegmentedControl
        aria-label="桌面图标排列"
        value={placementMode}
        options={placementOptions}
        onChange={setPlacementMode}
      />
      <Switch
        checked={autoArrange}
        onCheckedChange={(value) => {
          setAutoArrange(value);
          setLayout([]);
        }}
      >
        自动排列图标
      </Switch>
      <Desktop style={{ height: 380 }}>
        <div className="ds-scrollable" style={{ padding: 16, height: '100%', overflow: 'auto' }}>
          <GroupedDesktopGrid
            groups={groups}
            folderLabels={labels}
            label="桌面图标定位示例"
            items={[...items, clock]}
            rows={3}
            placementMode={placementMode}
            autoArrange={autoArrange}
            layout={layout}
            onLayoutChange={(next, folders) => {
              setLayout(next);
              setGroups(folders);
            }}
            selectedIds={selected}
            onSelectionChange={setSelected}
            onOpen={(item) => setOpened(`已请求打开：${item.label}`)}
            onItemContextMenu={(item, point) => setMenu({ ...point, label: item.label })}
          />
        </div>
        {menu && (
          <ContextMenu x={menu.x} y={menu.y} aria-label={`${menu.label}菜单`} onClose={() => setMenu(undefined)}>
            <ContextMenuItem icon="info" onClick={() => setOpened(`已选菜单项：${menu.label}`)}>
              图标信息
            </ContextMenuItem>
          </ContextMenu>
        )}
      </Desktop>
      <span role="status">{opened}</span>
    </Stack>
  );
}

export function DesktopPagerDemo() {
  const mobile = usePhoneDesktop();
  const [previewPhone, setPreviewPhone] = useState(false);
  const phone = mobile || previewPhone;
  const clock = useClock(phone);
  const [opened, setOpened] = useState('');
  const { pager: actions, context, open, setContext, entries, dialog } = usePageMenu();
  const [apps] = useState(() =>
    Array.from({ length: 24 }, (_, index) => ({
      ...items[index % items.length]!,
      id: String(index),
      label: String(index + 1),
    })),
  );
  const [groups, setGroups] = useState<DesktopPadGroup[]>(() => [
    { id: 'group', name: 'Apps', appIds: apps.slice(0, 10).map((app) => app.id), span: 3, rows: 3 },
  ]);
  const [pages, setPages] = useState<DesktopPageLayout>(() => ({
    pages: [['group', 'clock', ...apps.slice(10, 15).map((app) => app.id)], apps.slice(15).map((app) => app.id)],
    home: 0,
  }));
  return (
    <Stack>
      <Inline>
        {!mobile && <Button aria-pressed={previewPhone} onClick={() => setPreviewPhone(!previewPhone)}>手机四列预览</Button>}
        <Button onClick={() => actions.current?.add(-1)}>向左添加桌面</Button>
        <Button onClick={() => actions.current?.add(1)}>向右添加桌面</Button>
        <Button onClick={() => actions.current?.setHome()}>设为首页</Button>
      </Inline>
      <Desktop wallpaper="aurora" data-phone={phone || undefined} style={{ height: phone ? 680 : 540, maxWidth: phone ? 390 : undefined }} onContextMenu={(event) => {
        if (event.defaultPrevented) return;
        event.preventDefault();
        open(event.clientX, event.clientY);
      }}>
        <DesktopPadGrid
          pager={actions}
          items={[...apps, clock]}
          iconSize={64}
          padPages={pages}
          padGroups={groups}
          onPageMenu={open}
          onOpen={(id) => setOpened(`已请求打开：${apps.find((app) => app.id === id)?.label ?? id}`)}
          onPadPages={(layout, folders) => {
            setPages(layout);
            if (folders) setGroups(folders);
          }}
        />
      </Desktop>
      <span role="status">{opened}</span>
      {context && (
        <ContextMenu x={context.x} y={context.y} aria-label="管理桌面" onClose={() => setContext(null)}>
          {entries}
          <ContextMenuItem onClick={() => setContext(null)}>关闭</ContextMenuItem>
        </ContextMenu>
      )}
      {dialog}
    </Stack>
  );
}
