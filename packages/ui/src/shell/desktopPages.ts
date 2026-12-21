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

/** Drop at the snapped origin. Only displaced items may move, with the vacated rectangle preferred. */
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
  for (const cell of displaced.sort((a, b) => b.width * b.height - a.width * a.height)) {
    const options = [{ ...cell, page: source.page, column: source.column, row: source.row }];
    for (const p of new Set([page, source.page])) {
      for (let y = 0; y <= rows - cell.height; y++) {
        for (let x = 0; x <= columns - cell.width; x++) options.push({ ...cell, page: p, column: x, row: y });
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
