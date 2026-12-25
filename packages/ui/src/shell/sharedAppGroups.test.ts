import { describe, expect, it } from 'vitest';
import { mergeAppGroups, syncGroupGrid, syncGroupPages } from './sharedAppGroups';

const group = { id: 'group:docs', name: 'Docs', span: 2 as const, appIds: ['a', 'b'] };

describe('shared desktop groups', () => {
  it('keeps one owner for each app during migration', () => {
    const legacy = { ...group, id: 'group:old', appIds: ['b', 'c', 'd'] };
    expect(mergeAppGroups([group], [legacy])).toEqual([group, { ...legacy, appIds: ['c', 'd'] }]);
  });
  it('reuses local positions and removes obsolete page entries on split', () => {
    const point = { id: 'a', column: 3, row: 1 };
    const anchor = { ...point, id: group.id };
    expect(syncGroupGrid([point], [], [group])).toEqual([anchor]);
    expect(syncGroupGrid([anchor], [group], [])).toEqual([point]);
    const pages = syncGroupPages({ pages: [['b'], ['a', 'w']], home: 1, positions: [point] }, [], [group]);
    expect(pages).toEqual({ pages: [[group.id, 'w']], home: 0, positions: [anchor] });
    expect(syncGroupPages(pages, [group], []).pages).toEqual([['a', 'b', 'w']]);
  });
});
