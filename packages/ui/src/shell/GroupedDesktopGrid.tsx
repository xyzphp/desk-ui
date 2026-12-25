import { useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import { syncGroupGrid, transferGroupMember } from './sharedAppGroups';
import { useLabels } from '../foundation/ConfigProvider';
import { AppIcon } from './AppIcon';
import { useDesktop } from './Desktop';
import { DesktopFolder, GroupDragPreview } from './DesktopFolder';
import { DesktopIconGrid, type DesktopIconGridItem, type DesktopIconGridProps } from './DesktopIconGrid';
import { ConfirmDialog } from './Dialog';
import { FolderPanel } from './FolderPanel';
import { desktopIconMetrics } from './desktopIconPlacement';
import { groupMemberGrid, groupResize, reorderGroup, useGroupOrder, type GroupReorder, type GroupSize } from './groupOrder';
import type { GridPlacement } from './gridPlacement';

export interface DesktopAppGroup extends GroupSize {
  id: string;
  name: string;
  appIds: string[];
}

export interface GroupedDesktopGridProps extends Omit<DesktopIconGridProps, 'grouping' | 'onLayoutChange'> {
  groups: DesktopAppGroup[];
  folderLabels: ComponentProps<typeof DesktopFolder>['labels'] & { hint: string; create?: string };
  onLayoutChange: (layout: GridPlacement[], groups: DesktopAppGroup[]) => void;
}

function GroupTile({ group, members, title, open, reorder, release }: {
  group: DesktopAppGroup;
  members: DesktopIconGridItem[];
  title: string;
  open: (id: string) => void;
  reorder: GroupReorder;
  release: (id: string, event: PointerEvent<HTMLDivElement>) => void;
}) {
  const { cardStyle, glassMaterial } = useDesktop();
  const order = useGroupOrder(group.id, reorder, release);
  const { columns, rows } = groupMemberGrid(group.span, group.rows ?? group.span, members.length);
  if (group.span === 1) return (
    <div className="ds-pager-folder ds-widget-frame" data-card-material={glassMaterial}>
      {members.slice(0, 4).map((item) => (
        <AppIcon key={item.id} {...item.app} cornerMark={undefined} size={undefined} iconSize={undefined} />
      ))}
    </div>
  );
  return (
    <FolderPanel className="ds-pager-folder ds-pager-folder-large ds-widget-frame" liquid={cardStyle === 'liquid'}
      data-single-row={group.rows === 1 || undefined} data-card-material={glassMaterial} data-widget-interactive="" role="group" aria-label={title}
      style={{ gridTemplateColumns: `repeat(${columns},minmax(0,1fr))`, gridTemplateRows: `repeat(${rows},minmax(0,1fr)) auto` }}
      {...order.handlers}>
      <GroupDragPreview items={members} order={order} />
      {members.map((item) => (
        <div key={item.id} className="ds-pager-folder-member" {...order.memberProps(item.id)}>
          <AppIcon {...item.app} size={undefined} iconSize={undefined} variant="desktop" label={item.label}
            unreadCount={item.unreadCount} unreadLabel={item.unreadLabel} attention={item.attention}
            onClick={(event) => { if (event.detail === 1) open(item.id); }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (!event.repeat) open(item.id);
              }
            }} />
        </div>
      ))}
      <button className="ds-pager-folder-name" type="button" onClick={() => open(group.id)}><span>{title}</span></button>
    </FolderPanel>
  );
}

/** Controlled desktop layout. The host saves placements and membership in one update. */
export function GroupedDesktopGrid({ groups, folderLabels, items, layout = [], onLayoutChange, onOpen, onItemContextMenu,
  ...grid }: GroupedDesktopGridProps) {
  const [activeId, setActiveId] = useState('');
  const [draft, setDraft] = useState<Pick<DesktopAppGroup, 'name' | 'span' | 'rows'>>();
  const [splitting, setSplitting] = useState(false);
  const { cancel } = useLabels('popconfirm');
  const apps = new Map(items.filter((item) => item.kind !== 'widget').map((item) => [item.id, item]));
  const members = new Map<string, DesktopIconGridItem[]>();
  const grouped = new Set<string>();
  const tiles: DesktopIconGridItem[] = [];
  const active = groups.find((group) => group.id === activeId);
  const size = items.find((item) => item.app?.size)?.app?.size ?? 56;
  function save(next: DesktopAppGroup[]) {
    onLayoutChange([...layout], next);
  }
  function reorder(group: string, source: string, target: string) {
    save(reorderGroup(groups, group, source, target));
  }
  const canvas = useRef<HTMLElement | null>(null);
  const order = useGroupOrder(activeId, reorder, (id, event) => {
    if (!active) return;
    release(active, id, event);
    setActiveId('');
  });
  function open(id: string, edit = false) {
    if (grid.disabled) return;
    const group = groups.find((entry) => entry.id === id);
    if (group) {
      setActiveId(id);
      setSplitting(false);
      setDraft(edit ? { name: group.name, span: group.span, rows: group.rows } : undefined);
    } else {
      const app = apps.get(id);
      if (app && !app.disabled) onOpen?.(app);
    }
  }
  function editGroup(group: DesktopAppGroup, patch: Partial<Pick<DesktopAppGroup, 'name' | 'span' | 'rows'>>) {
    save(groups.map((entry) => entry === group ? { ...entry, ...patch } : entry));
  }
  function create(ids: string[], entries: GridPlacement[]) {
    const group = {
      id: 'group:' + (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)),
      name: '', span: 2 as const, appIds: ids,
    };
    const next = [...groups, group];
    onLayoutChange(syncGroupGrid(entries, groups, next), next);
    return group.id;
  }
  function combine(source: string, target: string, entries: GridPlacement[], sources: ReadonlySet<string>) {
    const existing = groups.find((group) => group.id === target);
    if (!existing) {
      create([target, source], entries);
      return;
    }
    const added = entries.filter((entry) => sources.has(entry.id) && apps.has(entry.id))
      .sort((a, b) => a.column - b.column || a.row - b.row).map((entry) => entry.id);
    const next = groups.map((group) => group === existing ? { ...group, appIds: [...group.appIds, ...added] } : group);
    onLayoutChange(syncGroupGrid(entries, groups, next), next);
  }
  function release(group: DesktopAppGroup, id?: string, event?: PointerEvent<HTMLDivElement>) {
    const area = event?.currentTarget.closest('.ds-grid-canvas') ?? canvas.current?.querySelector('.ds-grid-canvas');
    const rect = area?.getBoundingClientRect();
    if (event && id && area && rect) {
      const { clientX: x, clientY: y } = event;
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
      const target = Array.from(area.querySelectorAll<HTMLElement>('[data-grid-group]')).find((node) => {
        const box = node.getBoundingClientRect();
        return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
      })?.dataset.gridGroup;
      if (target) {
        const next = transferGroupMember(groups, group.id, target, id);
        if (next !== groups) onLayoutChange(syncGroupGrid(layout, groups, next), next);
        return;
      }
    }
    const remaining = id ? group.appIds.filter((member) => member !== id) : [];
    const keep = remaining.length >= 2;
    const next = groups.filter((entry) => entry !== group);
    if (keep) next.push({ ...group, appIds: remaining });
    else setActiveId('');
    const positions = layout.map((entry) => entry.id === group.id && !keep
      ? { ...entry, id: remaining[0] ?? group.appIds[0]!, width: 1, height: 1 } : entry);
    if (rect && event && id) {
      const { stepX, stepY } = desktopIconMetrics(size);
      positions.push({ id, column: Math.max(0, Math.floor((event.clientX - rect.left) / stepX)),
        row: Math.max(0, Math.floor((event.clientY - rect.top) / stepY)) });
    }
    onLayoutChange(positions, next);
  }
  for (const group of groups) {
    const visible = group.appIds.flatMap((id) => apps.get(id) ?? []);
    if (!visible.length) continue;
    members.set(group.id, visible);
    for (const item of visible) grouped.add(item.id);
    const title = group.name || folderLabels.title;
    tiles.push({
      id: group.id, label: title, kind: group.span === 1 ? 'icon' : 'widget', app: { size },
      width: group.span, height: group.rows ?? group.span,
      resize: groupResize(folderLabels.size, (span, rows) => editGroup(group, { span, rows })),
      unreadCount: visible.reduce((total, item) => total + (item.unreadCount ?? 0), 0),
      attention: visible.some((item) => item.attention),
      content: <GroupTile group={group} members={visible} title={title} open={open} reorder={reorder}
        release={(id, event) => release(group, id, event)} />,
    });
  }
  const visible = [...tiles, ...items.filter((item) => !grouped.has(item.id))];
  const cells = visible.reduce((count, item) => count + (item.width ?? 1) * (item.height ?? 1), 0);
  const rows = Math.max(grid.rows ?? 8, ...tiles.map((tile) => tile.height!), Math.ceil((cells + 1) / (grid.columns ?? 6)));
  return <>
    <DesktopIconGrid {...grid} ref={canvas} rows={rows} items={visible} layout={layout} onLayoutChange={(next) => onLayoutChange(next, groups)}
      grouping={{
        create, createLabel: folderLabels.create, combine,
        isGroup: (id) => members.has(id),
        canAddMany: (sources, target) => {
          const count = [...sources].filter((id) => apps.has(id)).length;
          return count > 0 && groups.some((group) => group.id === target && group.appIds.length + count <= 256);
        },
        canCombine: (source, target) => apps.has(source) && (apps.has(target) ||
          groups.some((group) => group.id === target && group.appIds.length < 256)),
      }}
      onOpen={(item) => open(item.id)} onItemContextMenu={(item, point) => {
        if (members.has(item.id)) open(item.id, true);
        else onItemContextMenu?.(item, point);
      }} />
    {active && members.has(active.id) && <>
      <DesktopFolder name={active.name} draft={draft} labels={folderLabels} items={members.get(active.id)!} order={order}
        onChange={setDraft} onEdit={() => open(active.id, true)} onClose={() => setActiveId('')} onOpen={open}
        onDone={() => {
          if (draft) editGroup(active, { name: draft.name.trim(), span: draft.span, rows: draft.rows });
          setDraft(undefined);
        }} onRemove={(id) => release(active, id)} onSplit={() => setSplitting(true)} />
      <ConfirmDialog open={splitting} title={folderLabels.split} message={folderLabels.hint} confirmLabel={folderLabels.split}
        cancelLabel={cancel} onCancel={() => setSplitting(false)} onConfirm={() => release(active)} />
    </>}
  </>;
}
