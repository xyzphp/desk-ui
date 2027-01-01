import { useState, type RefObject } from 'react';
import {
  ConfirmDialog, DesktopFolder, DesktopPager, groupResize, reorderGroup, syncGroupPages, transferGroupMember,
  useGroupOrder, useMessages, type DesktopIconGridItem, type DesktopPageLayout, type DesktopPagerHandle,
} from '@xyzos/desk-ui';
import { docsMessages } from './locale';
import type { DesktopPadGroup } from './usePreferences';

export interface DesktopPadGridProps {
  pager: RefObject<DesktopPagerHandle | null>;
  items: readonly DesktopIconGridItem[];
  iconSize: number;
  padPages: DesktopPageLayout;
  padGroups: DesktopPadGroup[];
  onPageMenu: (x: number, y: number, appId?: string) => void;
  onPadPages: (layout: DesktopPageLayout, groups?: DesktopPadGroup[]) => void;
  onOpen: (id: string) => void;
}

/** The live desktop and the component example share page and folder edits. */
export function DesktopPadGrid({ pager, items, iconSize, padPages, padGroups, onPageMenu, onPadPages, onOpen }: DesktopPadGridProps) {
  const docs = useMessages(docsMessages).docs;
  const [groupId, setGroupId] = useState('');
  function sortGroup(group: string, source: string, target: string) {
    onPadPages(padPages, reorderGroup(padGroups, group, source, target));
  }
  const order = useGroupOrder(groupId, sortGroup, (member, event) => {
    pager.current?.dropMember(member, groupId, event.clientX, event.clientY);
    setGroupId('');
  });
  const [draft, setDraft] = useState<Pick<DesktopPadGroup, 'name' | 'span' | 'rows'>>();
  const [splitOpen, setSplitOpen] = useState(false);
  const groups = padGroups;
  const byId = new Map(items.filter((item) => item.kind !== 'widget').map((item) => [item.id, item]));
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
      height: group.rows ?? group.span,
      resize: groupResize(docs.menu.folder.size, (span, rows) => {
        const layout = pager.current?.snapshot;
        if (layout) onPadPages(layout, groups.map((entry) => entry.id === group.id ? { ...entry, span, rows } : entry));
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
    setDraft(edit && group ? { name: group.name, span: group.span, rows: group.rows } : undefined);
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
    if (active.name === draft.name.trim() && active.span === draft.span && active.rows === draft.rows) {
      setDraft(undefined);
      return;
    }
    saveLayout(
      layout,
      groups.map((group) => (group === active ? { ...group, name: draft.name.trim(), span: draft.span, rows: draft.rows } : group)),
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
  return <>
    <DesktopPager
      label={docs.desktopIcons.gridAria}
      pageLabel={docs.menu.padPage}
      iconSize={iconSize}
      items={padItems}
      groupMembers={members}
      onGroupReorder={sortGroup}
      onGroupTransfer={(id, from, to, layout) => {
        const next = transferGroupMember(groups, from, to, id);
        if (next !== groups) onPadPages(syncGroupPages(layout, groups, next), next);
      }}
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
      <DesktopFolder name={active.name} draft={draft} labels={docs.menu.folder}
        items={members.get(active.id) ?? []} order={order} onChange={setDraft}
        onEdit={() => openGroup(active.id, true)} onDone={finishEdit}
        onClose={() => setGroupId('')} onOpen={onOpen} onRemove={(id) => release(active, id)}
        onSplit={() => setSplitOpen(true)} />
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
  </>;
}
