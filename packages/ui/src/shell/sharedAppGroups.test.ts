import { describe, expect, it } from 'vitest';
import { squareGroupBounds, transferGroupMember, mergeAppGroups, syncGroupGrid, syncGroupPages } from './sharedAppGroups';

const group = { id: 'group:docs', name: 'Docs', span: 2 as const, appIds: ['a', 'b'] };

describe('shared desktop groups', () => {
  it('centers a square in rectangular grid cells', () => {
    expect(squareGroupBounds({ left: 10, top: 10, width: 180, height: 220 })).toEqual({ left: 10, top: 30, width: 180, height: 180 });
  });
  it('moves an app directly between groups and restores the last member at the source position', () => {
    const other = { ...group, id: 'group:work', appIds: ['c', 'd'] };
    const before = [group, other];
    const after = transferGroupMember(before, group.id, other.id, 'a');
    expect(after).toEqual([{ ...other, appIds: ['c', 'd', 'a'] }]);
    expect(syncGroupGrid([{ id: group.id, column: 1, row: 2 }], before, after)).toEqual([{ id: 'b', column: 1, row: 2 }]);
    expect(transferGroupMember(before, group.id, group.id, 'a')).toBe(before);
  });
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
