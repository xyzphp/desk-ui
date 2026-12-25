import { usePageMenu } from '../../site/usePageMenu';
import { docsMessages } from '../../site/locale';
import { useState } from 'react';
import {
  appGradients,
  ContextMenu,
  ContextMenuItem,
  Desktop,
  GroupedDesktopGrid,
  useMessages,
  type DesktopAppGroup,
  DesktopWidgetFrame,
  DesktopPager,
  groupResize,
  usePhoneDesktop,
  reorderGroup,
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
function useClock(): DesktopIconGridItem {
  const [size, setSize] = useState({ width: 2, height: 1 });
  return {
    id: 'clock', label: '时钟', kind: 'widget', ...size,
    resize: {
      label: '调整尺寸',
      sizes: [{ cols: 2, rows: 1 }, { cols: 3, rows: 1 }, { cols: 2, rows: 2 }, { cols: 3, rows: 2 }],
      onChange: (width, height) => setSize({ width, height }),
    },
    content: <DesktopWidgetFrame title="时钟"><strong>10:08</strong></DesktopWidgetFrame>,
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
        <span className="ds-visually-hidden" role="status">
          {opened}
        </span>
      </Desktop>
    </Stack>
  );
}

export function DesktopPagerDemo() {
  const mobile = usePhoneDesktop();
  const [previewPhone, setPreviewPhone] = useState(false);
  const phone = mobile || previewPhone;
  const clock = useClock();
  const { pager: actions, context, open, setContext, entries, dialog } = usePageMenu();
  const [pages, setPages] = useState<DesktopPageLayout>();
  const [apps] = useState(() =>
    Array.from({ length: 24 }, (_, index) => ({
      ...items[index % items.length]!,
      id: String(index),
      label: String(index + 1),
    })),
  );
  const [folder, setFolder] = useState(() => ({ id: 'group', appIds: apps.slice(0, 10).map((app) => app.id) }));
  const [{ span, rows }, setSize] = useState({ span: 3, rows: 3 });
  const nextSpan = span === 4 ? 1 : span + 1;
  const members = folder.appIds.map((id) => apps[Number(id)]!);
  const loose = apps.filter((app) => !folder.appIds.includes(app.id));
  return (
    <Stack>
      <Inline>
        {!mobile && <Button aria-pressed={previewPhone} onClick={() => setPreviewPhone(!previewPhone)}>手机四列预览</Button>}
        <Button onClick={() => actions.current?.add(-1)}>向左添加桌面</Button>
        <Button onClick={() => actions.current?.add(1)}>向右添加桌面</Button>
        <Button onClick={() => actions.current?.setHome()}>设为首页</Button>
        <Button onClick={() => setSize({ span: nextSpan, rows: nextSpan })}>切换到 {nextSpan}×{nextSpan} 应用组</Button>
      </Inline>
      <Desktop wallpaper="aurora" data-phone={phone || undefined} style={{ height: phone ? 680 : 540, maxWidth: phone ? 390 : undefined }} onContextMenu={(event) => {
        if (event.defaultPrevented) return;
        event.preventDefault();
        open(event.clientX, event.clientY);
      }}>
        <DesktopPager
          label="Apps"
          items={[
            { id: folder.id, label: 'Apps', width: span, height: rows, resize: groupResize('应用组尺寸', (span, rows) => setSize({ span, rows })) },
            clock,
            ...loose,
          ]}
          groupMembers={new Map([[folder.id, members]])}
          onGroupReorder={(id, source, target) => setFolder(reorderGroup([folder], id, source, target)[0]!)}
          onGroup={(source, target, layout) => {
            if (target !== folder.id) return;
            setFolder({ ...folder, appIds: [...folder.appIds, source] });
            setPages({
              ...layout,
              pages: layout.pages.map((page) => page.filter((id) => id !== source)),
              positions: layout.positions?.filter((position) => position.id !== source),
            });
          }}
          onGroupMemberMove={(source, _, target, layout) => {
            if (members.length <= 2) return;
            setFolder({ ...folder, appIds: folder.appIds.filter((id) => id !== source) });
            const next = [...layout.pages];
            next[target.page] = [...(next[target.page] ?? []), source];
            setPages({
              ...layout,
              pages: next,
              positions: [...(layout.positions ?? []), { id: source, column: target.column, row: target.row }],
            });
          }}
          pageLabel={(page, total) => `${page} / ${total}`}
          actionsRef={actions}
          onBackgroundHold={open}
          onItemContextMenu={(item, point) => open(point.x, point.y, item.id)}
          pageLayout={pages}
          onPageLayoutChange={setPages}
        />
      </Desktop>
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
