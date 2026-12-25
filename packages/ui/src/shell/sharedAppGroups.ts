import type { DesktopAppGroup } from './GroupedDesktopGrid';
import { pruneEmptyPages, type DesktopPageLayout } from './desktopPages';
import type { GridPlacement } from './gridPlacement';

/** Read the former per-mode groups once. A member can only belong to one group. */
export function mergeAppGroups(primary: DesktopAppGroup[], legacy: DesktopAppGroup[]) {
  const taken = new Set<string>();
  const result: DesktopAppGroup[] = [];
  for (const group of [...primary, ...legacy]) {
    if (taken.has(group.id)) continue;
    const appIds = [...new Set(group.appIds)].filter((id) => !taken.has(id));
    if (appIds.length < 2) continue;
    taken.add(group.id);
    appIds.forEach((id) => taken.add(id));
    result.push({ ...group, appIds });
  }
  return result;
}

// Reuse a member's local position for a new group and the group's position for a split.
function replacements(ids: string[], previous: DesktopAppGroup[], groups: DesktopAppGroup[]) {
  const owners = new Map(groups.flatMap((group) => group.appIds.map((id) => [id, group.id] as const)));
  const saved = new Set(ids);
  const changes = new Map<string, string[]>();
  const active = new Set(groups.map((group) => group.id));
  for (const group of previous) {
    if (active.has(group.id) || !saved.has(group.id)) continue;
    const members = group.appIds.filter((id) => !owners.has(id) && !saved.has(id));
    changes.set(group.id, members);
  }
  for (const group of groups) {
    const anchor = saved.has(group.id) ? undefined : group.appIds.find((id) => saved.has(id));
    for (const id of group.appIds) changes.set(id, id === anchor ? [group.id] : []);
  }
  return changes;
}

export function syncGroupPages(layout: DesktopPageLayout, previous: DesktopAppGroup[], groups: DesktopAppGroup[]) {
  const changes = replacements(layout.pages.flat(), previous, groups);
  if (!layout.pages.some((page) => page.some((id) => changes.has(id)))) return layout;
  const pages = layout.pages.map((page) => page.flatMap((id) => changes.get(id) ?? id));
  const positions = layout.positions?.flatMap((entry) => {
    const ids = changes.get(entry.id);
    if (!ids) return entry;
    return ids.length ? { ...entry, id: ids[0]! } : [];
  });
  return pruneEmptyPages({ ...layout, pages, positions }).layout;
}

export function syncGroupGrid(layout: readonly GridPlacement[], previous: DesktopAppGroup[], groups: DesktopAppGroup[]) {
  const changes = replacements(layout.map((entry) => entry.id), previous, groups);
  return layout.flatMap((entry) => {
    const ids = changes.get(entry.id);
    if (!ids) return entry;
    return ids.length ? { id: ids[0]!, column: entry.column, row: entry.row } : [];
  });
}

/** Move one member in a single change, collapsing a one-member source. */
export function transferGroupMember(groups: DesktopAppGroup[], source: string, target: string, member: string) {
  const from = groups.find((group) => group.id === source);
  const to = groups.find((group) => group.id === target);
  if (!from || !to || from === to || !from.appIds.includes(member) || to.appIds.includes(member) || to.appIds.length >= 256) return groups;
  const remaining = from.appIds.filter((id) => id !== member);
  return groups.flatMap((group) => {
    if (group === from) return remaining.length >= 2 ? [{ ...from, appIds: remaining }] : [];
    if (group === to) return [{ ...to, appIds: [...to.appIds, member] }];
    return [group];
  });
}

export function groupBounds(box: { left: number; top: number; width: number; height: number }, cols = 1, rows = 1) {
  const unit = Math.min(box.width / cols, box.height / rows);
  const width = unit * cols;
  const height = unit * rows;
  return { left: box.left + (box.width - width) / 2, top: box.top + (box.height - height) / 2, width, height };
}
