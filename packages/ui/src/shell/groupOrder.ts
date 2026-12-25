import { useRef, useState, type HTMLAttributes } from 'react';

export const groupSpans = [1, 2, 3, 4] as const;
export type GroupSpan = typeof groupSpans[number];
export type GroupSize = { span: GroupSpan; rows?: GroupSpan };
export const groupSizes = groupSpans.flatMap(cols =>
  groupSpans.filter(rows => rows <= cols).map(rows => ({ cols, rows })),
);

export function readGroupSize(width: unknown, height: unknown, fallback: GroupSpan): GroupSize {
  const span = groupSpans.find(value => value === width) ?? fallback;
  const rows = groupSpans.find(value => value === height && value < span);
  return rows ? { span, rows } : { span };
}

export function groupMemberGrid(width: number, height: number, count: number) {
  const columns = Math.max(width, Math.ceil(Math.sqrt(count * width / height)));
  return { columns, rows: Math.max(height, Math.ceil(count / columns)) };
}

export function groupResize(label: string, save: (span: GroupSpan, rows: GroupSpan) => void) {
  return {
    label,
    sizes: groupSizes,
    onChange(cols: number, rows: number) {
      const size = groupSizes.find(size => size.cols === cols && size.rows === rows);
      if (size) save(size.cols, size.rows);
    },
  };
}

export type GroupReorder = (group: string, source: string, target: string) => void;

export function reorderGroup<T extends { id: string; appIds: string[] }>(
  groups: readonly T[], group: string, source: string, target: string,
) {
  return groups.map((entry) => {
    if (entry.id !== group || source === target) return entry;
    const appIds = entry.appIds.slice();
    const from = appIds.indexOf(source);
    const to = appIds.indexOf(target);
    if (from < 0 || to < 0) return entry;
    appIds.splice(from, 1);
    appIds.splice(to, 0, source);
    return { ...entry, appIds };
  });
}

export function memberAt(grid: HTMLElement, x: number, y: number) {
  const rect = grid.getBoundingClientRect();
  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
  const hit = grid.ownerDocument.elementFromPoint(x, y)?.closest<HTMLElement>('[data-pad-group-member]');
  return hit && grid.contains(hit) ? hit.dataset.padGroupMember : '';
}

export function adjacentMember(grid: HTMLElement, source: string, key: string) {
  const nodes = Array.from(grid.querySelectorAll<HTMLElement>('[data-pad-group-member]'));
  const from = nodes.findIndex((node) => node.dataset.padGroupMember === source);
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[key];
  return delta && from >= 0 ? nodes[from + delta]?.dataset.padGroupMember : undefined;
}

/** The open folder uses the same insertion order as the desktop preview. */
export function useGroupOrder(group: string, reorder: GroupReorder, onDropOutside?: (source: string, event: React.PointerEvent<HTMLDivElement>) => void) {
  const pointer = useRef<{ id: number; source: string; x: number; y: number } | null>(null);
  const moved = useRef(false);
  const preview = useRef<HTMLDivElement>(null);
  const highlighted = useRef<HTMLElement | null>(null);
  function highlight(node: HTMLElement | null) {
    if (node === highlighted.current) return;
    highlighted.current?.removeAttribute('data-group-hover');
    highlighted.current = node;
    node?.setAttribute('data-group-hover', '');
  }
  const [drag, setDrag] = useState<{ source: string; target?: string; x: number; y: number }>();
  function cancel() {
    highlight(null);
    pointer.current = null;
    setDrag(undefined);
  }
  const handlers: HTMLAttributes<HTMLDivElement> = {
    onPointerDown(event) {
      moved.current = false;
      const node = (event.target as Element).closest<HTMLElement>('[data-pad-group-member]');
      const source = node?.dataset.padGroupMember;
      if (!event.isPrimary || event.button !== 0 || !source || (event.target as Element).closest('button')) return;
      pointer.current = { id: event.pointerId, source, x: event.clientX, y: event.clientY };
    },
    onPointerMove(event) {
      const start = pointer.current;
      if (!start || start.id !== event.pointerId) return;
      const x = event.clientX - start.x;
      const y = event.clientY - start.y;
      if (!moved.current && Math.hypot(x, y) < 9) return;
      moved.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      const target = memberAt(event.currentTarget, event.clientX, event.clientY);
      if (onDropOutside) {
        const node = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>('[data-grid-group]');
        highlight(node && node.dataset.gridGroup !== group ? node : null);
        if (preview.current) preview.current.style.translate = `${event.clientX}px ${event.clientY}px`;
        if (!drag || drag.target !== target) setDrag({ source: start.source, target, x: event.clientX, y: event.clientY });
      } else setDrag({ source: start.source, target, x, y });
    },
    onPointerUp(event) {
      const start = pointer.current;
      if (!start || start.id !== event.pointerId) return;
      cancel();
      if (!moved.current) return;
      const target = memberAt(event.currentTarget, event.clientX, event.clientY);
      if (target && target !== start.source) reorder(group, start.source, target);
      if (target === undefined && onDropOutside) {
        const sheet = event.currentTarget.closest('.ds-folder-sheet')?.getBoundingClientRect();
        if (sheet && event.clientX >= sheet.left && event.clientX <= sheet.right &&
          event.clientY >= sheet.top && event.clientY <= sheet.bottom) return;
        onDropOutside(start.source, event);
      }
    },
    onPointerCancel: cancel,
    onLostPointerCapture(event) {
      if (event.target === event.currentTarget) cancel();
    },
    onPointerLeave(event) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) cancel();
    },
    onDragStart: (event) => event.preventDefault(),
    onClickCapture(event) {
      if (moved.current && event.detail) event.stopPropagation();
    },
    onKeyDown(event) {
      if (event.key === 'Escape' && pointer.current) {
        event.stopPropagation();
        cancel();
      }
      if (!event.altKey || !event.key.startsWith('Arrow')) return;
      const source = (event.target as Element).closest<HTMLElement>('[data-pad-group-member]')?.dataset.padGroupMember;
      if (!source) return;
      event.preventDefault();
      event.stopPropagation();
      const target = adjacentMember(event.currentTarget, source, event.key);
      if (target) reorder(group, source, target);
    },
  };
  return {
    handlers,
    preview: onDropOutside ? drag : undefined,
    attachPreview(node: HTMLDivElement | null) {
      preview.current = node;
    },
    memberProps: (id: string) => ({
      'data-pad-group-member': id,
      'data-sort-target': drag?.target === id || undefined,
      style: drag?.source === id
        ? onDropOutside ? { opacity: 0, pointerEvents: 'none' as const }
          : { transform: `translate(${drag.x}px, ${drag.y}px)`, pointerEvents: 'none' as const, zIndex: 1 }
        : undefined,
    }),
  };
}
