import { useRef, useState, type RefObject, type CSSProperties } from 'react';
import {
  AppIcon,
  groupResize,
  reorderGroup,
  useGroupOrder,
  Button,
  ConfirmDialog,
  DesktopIconGrid,
  DesktopIcons,
  DesktopPager,
  IconButton,
  Input,
  Modal,
  SegmentedControl,
  useDesktopIconViewport,
  useMessages,
  type DesktopIconGridItem,
  type DesktopPageLayout,
  type DesktopPagerHandle,
  type DesktopIconPlacementMode,
  type GridPlacement,
} from '@xyzos/desk-ui';
import { docText } from '../blocks/docText';
import { categories } from '../registry';
import {
  appearanceAppSpec,
  desktopIconPixels,
  type DesktopIconSize,
  type DesktopIconSort,
} from './appearance';
import { docsMessages } from './locale';
import { useLanguage } from './LocaleProvider';
import type { DesktopPadGroup } from './usePreferences';

interface DesktopCategoryIconsProps {
  pager: RefObject<DesktopPagerHandle | null>;
  onPageMenu: (x: number, y: number, appId?: string) => void;
  desktopMode?: 'pc' | 'pad';
  padPages: DesktopPageLayout;
  padGroups: DesktopPadGroup[];
  iconSize: DesktopIconSize;
  placementMode: DesktopIconPlacementMode;
  autoArrange: boolean;
  sort: DesktopIconSort;
  layout: readonly GridPlacement[];
  onLayoutChange: (layout: GridPlacement[]) => void;
  onPadPages: (layout: DesktopPageLayout, groups?: DesktopPadGroup[]) => void;
  selectedIds: readonly string[];
  onSelectionChange: (ids: string[]) => void;
  onOpen: (id: string) => void;
}

/** App shortcuts on the docs desktop (doc categories + Appearance Settings app) backed by persisted state. */
export function DesktopCategoryIcons({
  pager,
  onPageMenu,
  desktopMode = 'pc',
  padPages,
  padGroups,
  iconSize,
  placementMode,
  autoArrange,
  sort,
  layout,
  onLayoutChange,
  onPadPages,
  selectedIds,
  onSelectionChange,
  onOpen,
}: DesktopCategoryIconsProps) {
  const docs = useMessages(docsMessages).docs;
  const language = useLanguage();
  // Pad 桌面使用更紧凑的图标步进，避免在电脑窗口切换到 Pad 后仍沿用
  // 电脑桌面的超宽网格。布局仍由公共 DesktopIconGrid 负责计算和持久化。
  const effectiveIconSize = desktopMode === 'pad' ? 'small' : iconSize;
  const size = desktopIconPixels[effectiveIconSize];
  const entries = [
    ...categories.map(({ id, name, icon, color }) => ({
      id,
      label: docText(name, language.current),
      icon,
      color,
    })),
    appearanceAppSpec(docs.menu.appearanceSettings),
  ];
  const ordered =
    sort === 'name' ? [...entries].sort((a, b) => a.label.localeCompare(b.label, language.current)) : entries;
  const items: readonly DesktopIconGridItem[] = ordered.map(({ id, label, icon, color }) => ({
    id,
    label,
    app: { icon, color, shadow: 'tinted', size },
  }));
  const viewport = useRef<HTMLDivElement>(null);
  const [groupId, setGroupId] = useState('');
  function sortGroup(group: string, source: string, target: string) {
    onPadPages(padPages, reorderGroup(padGroups, group, source, target));
  }
  const order = useGroupOrder(groupId, sortGroup);
  const [draft, setDraft] = useState<{ name: string; span: 1 | 2 | 3 }>();
  const [splitOpen, setSplitOpen] = useState(false);
  const viewportProps = useDesktopIconViewport(viewport, items.length, size);

  if (desktopMode === 'pad') {
    const groups = padGroups;
    const byId = new Map(items.map((item) => [item.id, item]));
    const members = new Map<string, DesktopIconGridItem[]>();
    const grouped = new Set<string>();
    const folders: DesktopIconGridItem[] = [];
    for (const group of groups) {
      const visible = group.appIds.flatMap((id) => byId.get(id) ?? []);
      if (visible.length < 2) continue;
      members.set(group.id, visible);
      visible.forEach((item) => grouped.add(item.id));
      folders.push({
        id: group.id,
        label: group.name || docs.menu.folder.title,
        width: group.span,
        height: group.span,
        resize: groupResize(docs.menu.folder.size, (span) => {
          const layout = pager.current?.snapshot;
          if (layout) onPadPages(layout, groups.map((entry) => entry.id === group.id ? { ...entry, span } : entry));
        }),
      });
    }
    const active = groups.find((group) => group.id === groupId && members.has(group.id));
    const newGroupId = () =>
      `group:${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
    const saveLayout = (layout: DesktopPageLayout, nextGroups = groups) => onPadPages(layout, nextGroups);
    const combine = (source: string, target: string, layout: DesktopPageLayout) => {
      const existing = groups.find((group) => group.id === target);
      if (!byId.has(source) || (!existing && !byId.has(target))) return;
      const group = existing ?? { id: newGroupId(), name: '', span: 2 as const, appIds: [target] };
      if (group.appIds.length >= 256) return;
      const next = { ...group, appIds: [...group.appIds, source] };
      saveLayout(
        {
          ...layout,
          pages: layout.pages.map((page) =>
            page.includes(target) ? [group.id, ...page.filter((id) => id !== target && id !== source)] : page.filter((id) => id !== source),
          ),
          positions: layout.positions
            ?.filter((position) => position.id !== source)
            .map((position) => (position.id === target ? { ...position, id: group.id } : position)),
        },
        [...groups.filter((entry) => entry !== existing), next],
      );
    };
    const openGroup = (id: string, edit = false) => {
      const group = groups.find((entry) => entry.id === id);
      setDraft(edit && group ? { name: group.name, span: group.span } : undefined);
      setGroupId(id);
    };
    const release = (group: DesktopPadGroup, app?: string) => {
      const layout = pager.current?.snapshot;
      if (!layout) return;
      const remaining = app ? group.appIds.filter((id) => id !== app) : [];
      const keep = remaining.length >= 2;
      const replacements = keep ? [group.id] : app ? [...remaining, app] : group.appIds;
      const nextGroups = groups.filter((entry) => entry !== group);
      if (keep) nextGroups.push({ ...group, appIds: remaining });
      if (!keep) setGroupId('');
      saveLayout(
        {
          ...layout,
          pages: layout.pages.map((page) => page.flatMap((id) => (id === group.id ? replacements : id))),
          positions: layout.positions?.map((position) =>
            position.id === group.id ? { ...position, id: replacements[0]! } : position,
          ),
        },
        nextGroups,
      );
    };
    const finishEdit = () => {
      const layout = pager.current?.snapshot;
      if (!active || !layout || !draft) return;
      saveLayout(
        layout,
        groups.map((group) => (group === active ? { ...group, name: draft.name.trim(), span: draft.span } : group)),
      );
      setDraft(undefined);
    };
    const padItems = [...items.filter((item) => !grouped.has(item.id)), ...folders];
    // Keep the docs site visibly interactive on first use. When there is no
    // saved Pad layout yet, seed two pages so the pager dots and horizontal
    // navigation are available immediately.
    const hasSavedPadLayout = padPages.pages.some((page) => page.length > 0);
    const effectivePadPages =
      !hasSavedPadLayout && padItems.length > 1
        ? {
            ...padPages,
            pages: [
              padItems.slice(0, Math.ceil(padItems.length / 2)).map((item) => item.id),
              padItems.slice(Math.ceil(padItems.length / 2)).map((item) => item.id),
            ],
            home: 0,
          }
        : padPages;
    return (
      <DesktopIcons ref={viewport} className="docs-desktop-grid-area" data-desktop-mode="pad">
        <DesktopPager
          label={docs.desktopIcons.gridAria}
          pageLabel={docs.menu.padPage}
          iconSize={size + 8}
          items={padItems}
          groupMembers={members}
          onGroupReorder={sortGroup}
          onGroup={combine}
          onGroupMemberMove={(member, group, target, layout) => {
            const source = groups.find((entry) => entry.id === group);
            if (!source) return;
            const remaining = source.appIds.filter((id) => id !== member);
            const nextPages = layout.pages.map((page) =>
              page.flatMap((id) => (id === group && remaining.length < 2 ? remaining : id)),
            );
            while (nextPages.length <= target.page) nextPages.push([]);
            nextPages[target.page]!.push(member);
            const nextGroups =
              remaining.length >= 2
                ? groups.map((entry) => (entry === source ? { ...entry, appIds: remaining } : entry))
                : groups.filter((entry) => entry !== source);
            saveLayout(
              {
                ...layout,
                pages: nextPages,
                positions: [
                  ...(layout.positions?.filter((position) => position.id !== member) ?? []),
                  { id: member, column: target.column, row: target.row },
                ],
              },
              nextGroups,
            );
          }}
          actionsRef={pager}
          onBackgroundHold={onPageMenu}
          pageLayout={effectivePadPages}
          onPageLayoutChange={(layout) => saveLayout(layout)}
          onOpen={(item) => (members.has(item.id) ? openGroup(item.id) : onOpen(item.id))}
          onItemContextMenu={(item, point) => {
            if (members.has(item.id)) openGroup(item.id, true);
            else onPageMenu(point.x, point.y, item.id);
          }}
        />
        {active && (
          <Modal
            open
            title={
              <div className="docs-pad-folder-heading">
                {draft ? (
                  <Input
                    aria-label={docs.menu.folder.rename}
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.nativeEvent.isComposing) finishEdit();
                    }}
                  />
                ) : (
                  <button type="button" onClick={() => openGroup(active.id, true)}>
                    {active.name || docs.menu.folder.title}
                  </button>
                )}
                <Button size="sm" variant={draft ? 'primary' : 'quiet'} onClick={() => (draft ? finishEdit() : openGroup(active.id, true))}>
                  {draft ? docs.menu.folder.done : docs.menu.folder.edit}
                </Button>
              </div>
            }
            onCancel={() => setGroupId('')}
          >
            {draft && (
              <SegmentedControl
                aria-label={docs.menu.folder.size}
                variant="settings"
                value={String(draft.span)}
                options={['1', '2', '3'].map((value) => ({ value, label: `${value} × ${value}` }))}
                onChange={(value) => setDraft({ ...draft, span: value === '3' ? 3 : value === '1' ? 1 : 2 })}
              />
            )}
            <div className="docs-pad-members" data-desktop-interactive="" {...order.handlers}>
              {members.get(active.id)?.map((item) => (
                <div key={item.id} {...order.memberProps(item.id)}>
                  <AppIcon {...item.app} variant="desktop" size={56} label={item.label} inert={!!draft}
                    onClick={() => { setGroupId(''); onOpen(item.id); }}
                    onOpen={() => { setGroupId(''); onOpen(item.id); }} />
                  {draft && <IconButton icon="minus" label={`${docs.menu.folder.remove} ${item.label}`} onClick={() => release(active, item.id)} />}
                </div>
              ))}
            </div>
            {draft && (
              <Button variant="quiet" onClick={() => setSplitOpen(true)}>
                {docs.menu.folder.split}
              </Button>
            )}
          </Modal>
        )}
        {active && (
          <ConfirmDialog
            open={splitOpen}
            title={docs.menu.folder.split}
            message={docs.menu.folder.hint}
            confirmLabel={docs.menu.folder.split}
            cancelLabel={docs.themes.ok}
            onConfirm={() => {
              setSplitOpen(false);
              release(active);
            }}
            onCancel={() => setSplitOpen(false)}
          />
        )}
      </DesktopIcons>
    );
  }

  return (
    <DesktopIcons
      ref={viewport}
      className="docs-desktop-grid-area"
      data-desktop-mode={desktopMode}
      style={{ '--docs-icon-min-width': `${Math.max(84, size + 28)}px` } as CSSProperties}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && event.button === 0) onSelectionChange([]);
      }}
    >
      <DesktopIconGrid
        className="docs-desktop-grid"
        label={docs.desktopIcons.gridAria}
        items={items}
        placementMode={placementMode}
        autoArrange={autoArrange}
        {...viewportProps}
        layout={layout}
        onLayoutChange={onLayoutChange}
        selectedIds={selectedIds}
        onSelectionChange={onSelectionChange}
        onOpen={(item) => onOpen(item.id)}
      />
    </DesktopIcons>
  );
}
