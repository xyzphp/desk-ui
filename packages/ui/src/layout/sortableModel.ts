/** 沿用 moveImage 的移除后插入规则；禁用项固定位置且不能跨越。 */
export function reorderIds<T extends string>(order: readonly T[], id: T, to: number, locked: ReadonlySet<string>) {
  if (!Number.isInteger(to)) return order;
  const from = order.indexOf(id);
  const target = Math.max(0, Math.min(order.length - 1, to));
  if (from < 0 || from === target || locked.has(id)) return order;
  const crossed = order.slice(Math.min(from, target), Math.max(from, target) + 1);
  if (crossed.some((item) => locked.has(item))) return order;
  const next = [...order]; next.splice(from, 1); next.splice(target, 0, id);
  return next;
}
export function sameOrder(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}
export function insertionIndex(order: readonly string[], source: string, target: string, after: boolean) {
  const remaining = order.filter((id) => id !== source);
  const index = remaining.indexOf(target);
  return index < 0 ? order.indexOf(source) : index + (after ? 1 : 0);
}

export interface SortSlot { left: number; top: number; width: number; height: number }

/**
 * 拖动时每个条目的位移：被拖动的条目移到目标位置，经过的条目各让出一格。
 * 单行或单列按实际尺寸让位，换行的网格移到相邻格子。
 */
export function sortOffsets(slots: readonly SortSlot[], from: number, to: number) {
  const offsets = slots.map(() => ({ x: 0, y: 0 }));
  const source = slots[from], target = slots[to];
  if (!source || !target || from === to) return offsets;
  const forward = to > from;
  const passed = slots.slice(Math.min(from, to), Math.max(from, to) + 1);
  const aligned = (start: 'left' | 'top') => passed.every((slot) => Math.abs(slot[start] - source[start]) < 1);
  const along = (axis: 'x' | 'y', start: 'left' | 'top', size: 'width' | 'height') => {
    const end = (slot: SortSlot) => slot[start] + slot[size];
    const next = slots[forward ? from + 1 : from - 1]!;
    const shift = forward ? source[start] - next[start] : end(source) - end(next);
    offsets.forEach((offset, index) => {
      if (index === from) offset[axis] = forward ? end(target) - end(source) : target[start] - source[start];
      else if (forward ? index > from && index <= to : index >= to && index < from) offset[axis] = shift;
    });
  };
  if (aligned('left')) along('y', 'top', 'height');
  else if (aligned('top')) along('x', 'left', 'width');
  else {
    offsets.forEach((offset, index) => {
      const place = index === from ? target : forward ? index > from && index <= to && slots[index - 1]
        : index >= to && index < from && slots[index + 1];
      if (!place) return;
      offset.x = place.left - slots[index]!.left;
      offset.y = place.top - slots[index]!.top;
    });
  }
  return offsets;
}
