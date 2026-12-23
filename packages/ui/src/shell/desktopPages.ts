import type { DesktopIconGridItem } from './DesktopIconGrid';

export type PagePosition = { id: string; column: number; row: number };
export interface DesktopPageLayout {
  pages: string[][];
  home: number;
  positions?: PagePosition[];
}

type Cell = { item: DesktopIconGridItem; page: number; column: number; row: number; width: number; height: number };

export function overlaps(
  a: Pick<Cell, 'column' | 'row' | 'width' | 'height'>,
  b: Pick<Cell, 'column' | 'row' | 'width' | 'height'>,
) {
  return (
    a.column < b.column + b.width &&
    b.column < a.column + a.width &&
    a.row < b.row + b.height &&
    b.row < a.row + a.height
  );
}

/** Reserve saved rectangles before filling holes, so a new item cannot displace a pinned one. */
export function desktopPages(
  items: readonly DesktopIconGridItem[],
  columns: number,
  rows: number,
  saved = new Map<string, PagePosition>(),
) {
  const occupied = new Set<number>();
  const capacity = columns * rows;
  const cells: Cell[] = [];
  const pending: DesktopIconGridItem[] = [];
  function fit(item: DesktopIconGridItem, slot: number) {
    const width = Math.min(columns, Math.max(1, Math.floor(item.width || 1)));
    const height = Math.min(rows, Math.max(1, Math.floor(item.height || 1)));
    const column = slot % columns;
    const row = Math.floor((slot % capacity) / columns);
    if (column + width > columns || row + height > rows) return false;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) if (occupied.has(slot + y * columns + x)) return false;
    }
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) occupied.add(slot + y * columns + x);
    }
    cells.push({ item, page: Math.floor(slot / capacity), column, row, width, height });
    return true;
  }
  for (const item of items) {
    const pos = saved.get(item.id);
    const column = Math.min(pos?.column ?? 0, Math.max(0, columns - (item.width ?? 1)));
    const row = Math.min(pos?.row ?? 0, Math.max(0, rows - (item.height ?? 1)));
    if (!pos || !fit(item, row * columns + column)) pending.push(item);
  }
  const cursors = new Map<string, number>();
  for (const item of pending) {
    const shape = `${item.width ?? 1}x${item.height ?? 1}`;
    let slot = cursors.get(shape) ?? 0;
    while (!fit(item, slot)) slot++;
    cursors.set(shape, slot + 1);
  }
  return cells.sort((a, b) => a.page - b.page || a.row - b.row || a.column - b.column);
}

/** Manual page boundaries survive reflow. Hidden items keep their original page. */
export function arrangePages(
  items: readonly DesktopIconGridItem[],
  columns: number,
  rows: number,
  layout?: DesktopPageLayout,
) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const groups = layout?.pages.length ? layout.pages.map((ids) => [...ids]) : [[] as string[]];
  const known = new Set(groups.flat());
  const home = Math.max(0, Math.min(layout?.home ?? 0, groups.length - 1));
  for (const item of items) if (!known.has(item.id)) groups[home]!.push(item.id);
  const saved = new Map(layout?.positions?.map((pos) => [pos.id, pos]));
  const pages: string[][] = [];
  const cells: Cell[] = [];
  let start = 0;
  for (const [i, group] of groups.entries()) {
    if (i === home) start = pages.length;
    const base = pages.length;
    pages.push(group.filter((id) => !byId.has(id)));
    const visible = group.flatMap((id) => byId.get(id) ?? []);
    for (const cell of desktopPages(visible, columns, rows, saved)) {
      const page = base + cell.page;
      if (page === pages.length) pages.push([]);
      cells.push({ ...cell, page });
      pages[page]!.push(cell.item.id);
    }
  }
  return { pages, home: start, cells };
}

/** Remove empty pages after moves while keeping at least one page and remapping home/active page indices. */
export function pruneEmptyPages(layout: DesktopPageLayout, activePage?: number) {
  const pages: string[][] = [];
  let home = 0;
  let removedBeforeHome = 0;
  let removedBeforeActive = 0;
  let keptHome = false;
  for (let i = 0; i < layout.pages.length; i++) {
    const ids = layout.pages[i]!;
    if (ids.length === 0) {
      if (i < layout.home) removedBeforeHome++;
      if (activePage !== undefined && i < activePage) removedBeforeActive++;
      continue;
    }
    if (i === layout.home) {
      home = pages.length;
      keptHome = true;
    }
    pages.push(ids);
  }
  if (!pages.length) {
    return {
      layout: { ...layout, pages: [[]], home: 0 },
      page: 0,
      changed: layout.pages.length !== 1 || layout.home !== 0,
    };
  }
  if (!keptHome) home = Math.max(0, Math.min(layout.home - removedBeforeHome, pages.length - 1));
  const page =
    activePage !== undefined ? Math.max(0, Math.min(activePage - removedBeforeActive, pages.length - 1)) : home;
  const changed = pages.length !== layout.pages.length || home !== layout.home;
  return { layout: changed ? { ...layout, pages, home } : layout, page, changed };
}

/** Drop at the snapped origin. Only displaced items may move; cross-page drops prefer staying on the target page. */
export function dropOnPage(
  cells: Cell[],
  source: Cell,
  page: number,
  column: number,
  row: number,
  columns: number,
  rows: number,
) {
  const target = { ...source, page, column, row };
  const displaced = cells.filter((cell) => cell !== source && cell.page === page && overlaps(target, cell));
  if (displaced.some((cell) => cell.item.disabled)) return;
  const fixed = cells.filter((cell) => cell !== source && !displaced.includes(cell));
  const moved = [target];
  const samePage = source.page === page;
  for (const cell of displaced.sort((a, b) => b.width * b.height - a.width * a.height)) {
    const options: Cell[] = [];
    if (samePage) {
      // Same-page swap prefers the vacated slot first so swapping two icons stays predictable.
      options.push({ ...cell, page: source.page, column: source.column, row: source.row });
      for (let y = 0; y <= rows - cell.height; y++) {
        for (let x = 0; x <= columns - cell.width; x++) options.push({ ...cell, page, column: x, row: y });
      }
    } else {
      // Cross-page drop keeps displaced items on the target page (nearest open slot first)
      // and only falls back to the source page when the target page has no room left.
      const targetSlots: Cell[] = [];
      for (let y = 0; y <= rows - cell.height; y++) {
        for (let x = 0; x <= columns - cell.width; x++) targetSlots.push({ ...cell, page, column: x, row: y });
      }
      targetSlots.sort(
        (a, b) =>
          Math.abs(a.column - cell.column) +
            Math.abs(a.row - cell.row) -
            (Math.abs(b.column - cell.column) + Math.abs(b.row - cell.row)) ||
          a.row - b.row ||
          a.column - b.column,
      );
      options.push(...targetSlots);
      options.push({ ...cell, page: source.page, column: source.column, row: source.row });
      for (let y = 0; y <= rows - cell.height; y++) {
        for (let x = 0; x <= columns - cell.width; x++) options.push({ ...cell, page: source.page, column: x, row: y });
      }
    }
    const next = options.find(
      (option) =>
        option.column + option.width <= columns &&
        option.row + option.height <= rows &&
        !moved.some((other) => other.page === option.page && overlaps(other, option)) &&
        !fixed.some((other) => other.page === option.page && overlaps(other, option)),
    );
    if (!next) return;
    moved.push(next);
  }
  return moved;
}
