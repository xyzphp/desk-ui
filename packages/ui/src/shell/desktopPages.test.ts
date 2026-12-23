import { describe, expect, it } from 'vitest';
import { arrangePages, dropOnPage, pruneEmptyPages } from './desktopPages';

const icon = (id: string) => ({ id, label: id, kind: 'icon' as const });

describe('desktopPages', () => {
  it('keeps displaced items on the target page when dropping across pages', () => {
    const items = [icon('a'), icon('b'), icon('c')];
    const arranged = arrangePages(items, 2, 2, { pages: [['a'], ['b', 'c']], home: 0 });
    const source = arranged.cells.find((cell) => cell.item.id === 'a')!;
    const target = arranged.cells.find((cell) => cell.item.id === 'b')!;

    const moved = dropOnPage(arranged.cells, source, target.page, target.column, target.row, 2, 2);
    expect(moved).toBeDefined();
    expect(moved!.find((cell) => cell.item.id === 'a')).toMatchObject({
      page: 1,
      column: target.column,
      row: target.row,
    });
    expect(moved!.find((cell) => cell.item.id === 'b')?.page).toBe(1);
  });

  it('falls back to the vacated source slot when the target page is full', () => {
    const items = [icon('a'), icon('b'), icon('c'), icon('d'), icon('e')];
    const arranged = arrangePages(items, 2, 2, { pages: [['a'], ['b', 'c', 'd', 'e']], home: 0 });
    const source = arranged.cells.find((cell) => cell.item.id === 'a')!;
    const target = arranged.cells.find((cell) => cell.item.id === 'b')!;

    const moved = dropOnPage(arranged.cells, source, target.page, target.column, target.row, 2, 2);
    expect(moved).toBeDefined();
    expect(moved!.find((cell) => cell.item.id === 'a')).toMatchObject({
      page: 1,
      column: target.column,
      row: target.row,
    });
    expect(moved!.find((cell) => cell.item.id === 'b')).toMatchObject({
      page: 0,
      column: source.column,
      row: source.row,
    });
  });

  it('prunes empty pages while keeping at least one page and remapping home and active page', () => {
    const pruned = pruneEmptyPages({ pages: [[], ['b', 'c'], [], ['d']], home: 3 }, 1);
    expect(pruned.changed).toBe(true);
    expect(pruned.layout.pages).toEqual([['b', 'c'], ['d']]);
    expect(pruned.layout.home).toBe(1);
    expect(pruned.page).toBe(0);

    const single = pruneEmptyPages({ pages: [[], []], home: 1 }, 1);
    expect(single.layout.pages).toEqual([[]]);
    expect(single.layout.home).toBe(0);
    expect(single.page).toBe(0);
  });
});
