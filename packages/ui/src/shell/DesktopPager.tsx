import { WidgetResizeGrip } from './WidgetResizeGrip';
import { groupBounds } from './sharedAppGroups';
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type Ref,
} from 'react';
import { AppIcon } from './AppIcon';
import { useDesktop } from './Desktop';
import { adjacentMember, groupMemberGrid, memberAt, type GroupReorder } from './groupOrder';
import type { DesktopIconGridItem, DesktopIconGridProps } from './DesktopIconGrid';
import { arrangePages, desktopPages, dropOnPage, pruneEmptyPages, type DesktopPageLayout } from './desktopPages';
import { FolderPanel } from './FolderPanel';

export interface DesktopPagerHandle {
  page: number;
  count: number;
  home: number;
  empty: boolean;
  add: (direction: -1 | 1) => void;
  move: (direction: -1 | 1) => void;
  setHome: () => void;
  removeEmpty: () => void;
  dropMember: (member: string, source: string, x: number, y: number) => void;
  moveItem: (id: string, target: number) => void;
  snapshot: DesktopPageLayout;
}

export interface DesktopPagerProps extends Pick<
  DesktopIconGridProps,
  'label' | 'items' | 'onOpen' | 'onItemContextMenu'
> {
  pageLabel: (page: number, total: number) => string;
  iconSize?: number;
  pageLayout?: DesktopPageLayout;
  onPageLayoutChange?: (value: DesktopPageLayout) => void;
  actionsRef?: Ref<DesktopPagerHandle>;
  onBackgroundHold?: (x: number, y: number) => void;
  onBackgroundSwipe?: (direction: 'up' | 'down') => void;
  onOrderChange?: (ids: string[]) => void;
  groupMembers?: ReadonlyMap<string, readonly DesktopIconGridItem[]>;
  onGroup?: (source: string, target: string, layout: DesktopPageLayout) => void;
  onGroupReorder?: GroupReorder;
  onGroupTransfer?: (member: string, source: string, target: string, layout: DesktopPageLayout) => void;
  onGroupMemberMove?: (
    member: string,
    group: string,
    target: { page: number; column: number; row: number },
    layout: DesktopPageLayout,
  ) => void;
}

type Gesture = {
  widget?: {
    node: HTMLElement;
    rect: DOMRect;
    handle: boolean;
    frame?: number;
    x: number;
    y: number;
    column: number;
    row: number;
  };
  icon?: {
    node: HTMLElement | null;
    rect: DOMRect;
    frame?: number;
    x: number;
    y: number;
    column: number;
    row: number;
    candidate?: string;
    page: number;
  };
  phoneIcon: boolean;
  holdX: number;
  holdY: number;
  pointer: number;
  started: number;
  x: number;
  y: number;
  item?: DesktopIconGridItem;
  groupId?: string;
  grid?: HTMLElement;
  memberOrigin?: { left: number; top: number; width: number; height: number };
  dragLocked?: boolean;
  mode: 'pending' | 'held' | 'drag' | 'swipe' | 'vertical';
  timer?: number;
  edge?: number;
  direction?: number;
};

const controls =
  'button, input, textarea, select, a, iframe, audio, video, [contenteditable], [data-widget-interactive]';

// Display a three-column widget at full phone width without changing its provider contract.
function phoneItem(item: DesktopIconGridItem): DesktopIconGridItem {
  if (item.kind !== 'widget') return item;
  const resize = item.resize;
  const sizes = resize?.sizes ?? [];
  const native = (rows: number) => sizes.some(size => size.cols === 4 && size.rows === rows);
  return {
    ...item,
    width: item.width === 3 ? 4 : item.width,
    resize: resize && {
      ...resize,
      sizes: sizes.filter(size => size.cols !== 3 || !native(size.rows))
        .map(size => size.cols === 3 ? { cols: 4, rows: size.rows } : size),
      onChange: (cols, rows) => resize.onChange(cols === 4 && !native(rows) ? 3 : cols, rows),
    },
  };
}

export function DesktopPager({
  items: sourceItems,
  label,
  pageLabel,
  iconSize: preferredSize = 64,
  pageLayout,
  onPageLayoutChange,
  actionsRef,
  onBackgroundHold,
  onBackgroundSwipe,
  onOpen,
  onItemContextMenu,
  onOrderChange,
  groupMembers,
  onGroup,
  onGroupReorder,
  onGroupTransfer,
  onGroupMemberMove,
}: DesktopPagerProps) {
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const blockClick = useRef(false);
  const [size, setSize] = useState({ width: 0, height: 0, unit: 0 });
  const [index, setIndex] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; live?: boolean }>();
  const [dragMember, setDragMember] = useState<{
    groupId: string;
    item: DesktopIconGridItem;
    left: number;
    top: number;
    width: number;
    height: number;
  }>();
  const [ready, setReady] = useState<string>();
  const [sortTarget, setSortTarget] = useState<string>();
  const [transferTarget, setTransferTarget] = useState<string>();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { phone, glassMaterial, cardStyle } = useDesktop();
  const items = useMemo(() => {
    // 分页桌面的列数由屏幕决定，占满一行的小组件取足够大的宽度，由排布收到整行。
    const sized = sourceItems.map((item) => (item.fill ? { ...item, width: 12 } : item));
    return phone ? sized.map(phoneItem) : sized;
  }, [phone, sourceItems]);
  const areaHeight = Math.max(1, size.height - 40);
  const unit = size.unit || 116;
  const columns = phone ? 4 : Math.max(3, Math.min(12, Math.floor(size.width / Math.max(96, unit + 16))));
  // Keep four full rows available for a 4×4 folder even in landscape.
  const dx = phone ? Math.min(size.width / columns, areaHeight / 4) : size.width / columns;
  const rows = phone
    ? Math.max(4, Math.floor(areaHeight / Math.max(1, dx)))
    : Math.max(3, Math.min(8, Math.floor(areaHeight / Math.max(96, unit))));
  const dy = phone ? dx : areaHeight / rows;
  const iconSize = phone ? Math.min(preferredSize, Math.max(32, Math.floor(Math.min(dx - 12, dy - 32)))) : preferredSize;
  const insetX = (size.width - dx * columns) / 2;
  const insetY = (areaHeight - dy * rows) / 2;
  const { cells, pages, home } = useMemo(
    () => arrangePages(items, columns, rows, pageLayout),
    [items, columns, rows, pageLayout],
  );
  const positions = pageLayout?.positions;
  const count = pages.length;
  function bounds(cell: (typeof cells)[number]) {
    const box = {
      left: cell.page * size.width + insetX + cell.column * dx,
      top: insetY + cell.row * dy,
      width: cell.width * dx,
      height: cell.height * dy,
    };
    return groupMembers?.has(cell.item.id) && cell.width > 1 ? groupBounds(box, cell.width, cell.height) : box;
  }

  // Light mode uses a frosted base palette even when liquid glass is enabled.
  const liquid = cardStyle === 'liquid';
  const canDrag = !!(onOrderChange || onPageLayoutChange);
  const preview = !!drag && index === count && !!onPageLayoutChange && count < 512;
  const page = preview ? count : Math.min(index ?? home, count - 1);
  const turn = (delta: number) => setIndex(Math.max(0, Math.min(count - 1, page + delta)));

  useLayoutEffect(() => {
    const node = viewport.current!;
    const measure = () => {
      const unit = parseFloat(getComputedStyle(node).getPropertyValue('--ds-pager-widget-unit'));
      setSize({ width: node.clientWidth, height: node.clientHeight, unit: unit >= 80 ? unit : 0 });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function cancel() {
    const widget = gesture.current?.widget;
    if (widget) {
      if (widget.frame !== undefined) window.cancelAnimationFrame(widget.frame);
      widget.node.style.removeProperty('translate');
    }
    const icon = gesture.current?.icon;
    if (icon) {
      if (icon.frame !== undefined) window.cancelAnimationFrame(icon.frame);
      icon.node?.style.removeProperty('translate');
    }
    window.clearTimeout(gesture.current?.timer);
    window.clearInterval(gesture.current?.edge);
    gesture.current = null;
    setReady(undefined);
    setDrag(undefined);
    setDragMember(undefined);
    setSortTarget(undefined);
    setTransferTarget(undefined);
    track.current?.removeAttribute('data-swiping');
    track.current?.style.removeProperty('--swipe-x');
  }
  useEffect(() => {
    const node = root.current!;
    let distance = 0;
    let turned = false;
    let last = 0;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY) || gesture.current || count < 2) return;
      if ((event.target as Element).closest(`${controls}, [data-widget-grid-item]`)) return;
      event.preventDefault();
      if (event.timeStamp - last > 180) {
        distance = 0;
        turned = false;
      }
      last = event.timeStamp;
      if (turned) return;
      distance += event.deltaX;
      if (Math.abs(distance) < 42) return;
      setIndex((value) => Math.max(0, Math.min(count - 1, (value ?? home) + Math.sign(distance))));
      turned = true;
    }
    function interruptTouch(event: globalThis.PointerEvent) {
      if (gesture.current && event.pointerType === 'touch' && !event.isPrimary) {
        blockClick.current = true;
        cancel();
      }
      const target = event.target;
      if (target instanceof Node && !node.contains(target)) setSelectedId(null);
    }
    window.addEventListener('pointerdown', interruptTouch, true);
    node.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('blur', cancel);
    return () => {
      node.removeEventListener('wheel', wheel);
      window.removeEventListener('pointerdown', interruptTouch, true);
      window.removeEventListener('blur', cancel);
      cancel();
    };
  }, [count, columns, rows, home]);

  useLayoutEffect(() => {
    if (index !== null && index !== page) setIndex(page);
    const selected = root.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const dots = selected?.parentElement;
    if (selected && dots) dots.scrollLeft = selected.offsetLeft - (dots.clientWidth - selected.offsetWidth) / 2;
  }, [index, page, count]);

  const canSelectCell = (cell: (typeof cells)[number] | undefined) => {
    if (!cell || cell.item.disabled) return false;
    const isWidget = cell.item.kind === 'widget';
    const isGroup = Boolean(groupMembers?.has(cell.item.id));
    const expanded = isGroup && (cell.width > 1 || cell.height > 1);
    const hasResize = (cell.item.resize?.sizes.length ?? 0) >= 2 && (isWidget || isGroup);
    const hasGrip = canDrag && (isWidget || expanded);
    return hasResize || hasGrip;
  };
  const activeSelectedId = (() => {
    if (!selectedId || drag) return null;
    const match = cells.find((cell) => cell.item.id === selectedId);
    if (!match || match.page !== page) return null;
    return canSelectCell(match) ? selectedId : null;
  })();

  useEffect(() => {
    setSelectedId(null);
  }, [page]);

  useEffect(() => {
    if (drag) setSelectedId(null);
  }, [drag]);

  function down(event: PointerEvent<HTMLElement>) {
    if (!event.isPrimary || event.button !== 0 || event.defaultPrevented) return;
    blockClick.current = false;
    if (gesture.current) cancel();
    const target = event.target as Element;
    const widgetTouch = event.pointerType === 'touch' && !!target.closest('[data-widget-grid-item]');
    const control = target.closest(controls);
    if (target.closest('.ds-pager-dots')) return;
    if (widgetTouch) {
      if (target.closest('input, textarea, select, iframe, audio, video, [contenteditable], [role="slider"], .ds-widget-resize')) return;
    } else if (control) return;
    const memberNode = target.closest<HTMLElement>('[data-pad-group-member]');
    const groupNode = memberNode?.closest<HTMLElement>('[data-pad-group]');
    const memberId = memberNode?.dataset.padGroupMember;
    const groupId = groupNode?.dataset.padGroup;
    const id = memberId ?? target.closest<HTMLElement>('[data-pad-id]')?.dataset.padId;
    const item = memberId
      ? groupMembers?.get(groupId ?? '')?.find((entry) => entry.id === memberId)
      : items.find((entry) => entry.id === id);
    if (item?.disabled) return;
    const memberRect = memberNode?.getBoundingClientRect();
    const viewportRect = viewport.current?.getBoundingClientRect();
    const memberOrigin =
      memberRect && viewportRect
        ? {
            left: memberRect.left - viewportRect.left,
            top: memberRect.top - viewportRect.top,
            width: memberRect.width,
            height: memberRect.height,
          }
        : undefined;
    const surface = event.currentTarget;
    const slot = canDrag && widgetTouch && item?.kind === 'widget'
      ? target.closest<HTMLElement>('[data-widget-grid-item]')
      : null;
    const state: Gesture = {
      widget: slot && viewportRect ? {
        node: slot, rect: viewportRect, handle: !!target.closest('.ds-desktop-grip'),
        x: 0, y: 0, column: 0, row: 0,
      } : undefined,
      icon: !slot && !memberId && item && item.kind !== 'widget' && viewportRect ? {
        node: target.closest<HTMLElement>('[data-pad-id]'),
        rect: viewportRect,
        x: 0,
        y: 0,
        column: 0,
        row: 0,
        page,
      } : undefined,
      phoneIcon: !!phone && event.pointerType === 'touch' && canDrag && !!item && item.kind !== 'widget',
      holdX: event.clientX,
      holdY: event.clientY,
      pointer: event.pointerId,
      started: event.timeStamp,
      x: event.clientX,
      y: event.clientY,
      item,
      groupId: memberId ? groupId : undefined,
      grid: memberNode?.parentElement ?? undefined,
      memberOrigin,
      mode: 'pending',
    };
    state.dragLocked = (widgetTouch && !state.widget?.handle) || (!!target.closest('.ds-pager-folder-large') && !memberId);
    gesture.current = state;
    // 条形小组件几乎全是控件，长按两端的按钮也能打开操作菜单。
    if (widgetTouch && control && item?.shape !== 'bar') return;
    if (!item && onBackgroundHold) {
      state.timer = window.setTimeout(() => {
        gesture.current = null;
        blockClick.current = true;
        onBackgroundHold(state.x, state.y);
      }, 480);
    } else if (item && (event.pointerType !== 'mouse' || onItemContextMenu)) {
      state.timer = window.setTimeout(() => {
        state.mode = 'held';
        if (!state.dragLocked) {
          if (state.phoneIcon) {
            // Discard finger drift while waiting so the icon doesn't jump on pickup.
            state.x = state.holdX;
            state.y = state.holdY;
            blockClick.current = true;
            surface.setPointerCapture?.(state.pointer);
          }
          setDrag({ id: item.id, x: 0, y: 0 });
          if (state.groupId && memberOrigin) setDragMember({ groupId: state.groupId, item, ...memberOrigin });
        }
      }, state.phoneIcon && !state.dragLocked ? 320 : 420);
    }
  }

  function move(event: PointerEvent<HTMLElement>) {
    const state = gesture.current;
    if (!state || state.pointer !== event.pointerId) return;
    const x = event.clientX - state.x;
    const y = event.clientY - state.y;
    if (state.mode === 'pending' || state.mode === 'held') {
      const touch = event.pointerType === 'touch';
      const horizontal = Math.abs(x) > Math.abs(y) * (touch ? 1.05 : 1.15);
      const distance = Math.hypot(x, y);
      const direct = state.widget?.handle;
      // A deliberate sideways motion must beat the icon pickup timer, even on slow swipes.
      const swipeStart = touch && state.mode === 'pending' && !direct && horizontal && Math.abs(x) >= 7;
      if (!swipeStart && state.phoneIcon && !state.dragLocked && state.mode === 'pending' && distance < 15) {
        state.holdX = event.clientX;
        state.holdY = event.clientY;
        return;
      }
      if (!swipeStart && distance < (direct ? 4 : state.phoneIcon && state.mode === 'held' ? 5 : 9)) return;
      window.clearTimeout(state.timer);
      blockClick.current = true;
      if (state.item && !state.dragLocked && canDrag && (direct || event.pointerType === 'mouse' || state.mode === 'held'))
        state.mode = 'drag';
      else if (horizontal) state.mode = 'swipe';
      else if (!state.item && touch && onBackgroundSwipe && Math.abs(y) > Math.max(15, Math.abs(x) * 1.5))
        state.mode = 'vertical';
      else if (distance < 22 || (touch && Math.abs(y) <= Math.abs(x) * 1.5)) return;
      else return cancel();
      if ((state.widget || state.icon) && state.mode === 'drag')
        setDrag({ id: state.item!.id, x: 0, y: 0, live: !!state.icon });
      if (state.mode === 'drag' && state.groupId && state.memberOrigin && !dragMember)
        setDragMember({ groupId: state.groupId, item: state.item!, ...state.memberOrigin });
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (state.mode === 'vertical') return;
    if (state.mode === 'swipe') {
      const boundary = x > 0 ? page === 0 : page === count - 1;
      // Move only the track during a swipe. Reconcile the desktop once on release.
      const offset = Math.sign(x) * Math.min(size.width, Math.abs(x)) * (boundary ? 0.15 : 1);
      track.current?.setAttribute('data-swiping', '');
      track.current?.style.setProperty('--swipe-x', `${offset}px`);
      return;
    }
    const widget = state.widget;
    const rect = widget?.rect ?? state.icon?.rect ?? viewport.current!.getBoundingClientRect();
    const hit = state.grid && memberAt(state.grid, event.clientX, event.clientY);
    if (state.grid) {
      setSortTarget(hit);
      setTransferTarget(hit === undefined ? transferAt(event.clientX, event.clientY, state.groupId) : undefined);
    }
    const edge = state.phoneIcon || widget ? Math.min(24, dx * 0.3) : 36;
    const direction = hit !== undefined ? 0 : event.clientX < rect.left + edge ? -1 : event.clientX > rect.right - edge ? 1 : 0;
    if (direction !== state.direction) {
      window.clearInterval(state.edge);
      state.direction = direction;
      if (direction)
        state.edge = window.setInterval(() => {
          setIndex((value) =>
            Math.max(0, Math.min(onPageLayoutChange && count < 512 ? count : count - 1, (value ?? home) + direction)),
          );
        }, 650);
    }
    if (state.icon) {
      const icon = state.icon;
      icon.x = x;
      icon.y = y;
      if (icon.frame !== undefined) return;
      icon.frame = window.requestAnimationFrame(() => {
        icon.frame = undefined;
        if (gesture.current !== state || state.mode !== 'drag') return;
        icon.node?.style.setProperty('translate', `${icon.x}px ${icon.y}px`);
        const column = Math.round(icon.x / dx);
        const row = Math.round(icon.y / dy);
        const nextCandidate = groupTarget(state.item!.id, icon.x, icon.y);
        if (
          icon.column === column &&
          icon.row === row &&
          icon.candidate === nextCandidate &&
          icon.page === page
        )
          return;
        icon.column = column;
        icon.row = row;
        icon.candidate = nextCandidate;
        icon.page = page;
        setDrag({ id: state.item!.id, x: icon.x, y: icon.y, live: true });
      });
      return;
    }
    if (!widget) return setDrag({ id: state.item!.id, x, y });
    // Keep the card under the finger. React only needs the snapped position for the preview.
    widget.x = x;
    widget.y = y;
    if (widget.frame !== undefined) return;
    widget.frame = window.requestAnimationFrame(() => {
      widget.frame = undefined;
      widget.node.style.translate = `${widget.x}px ${widget.y}px`;
      const column = Math.round(widget.x / dx);
      const row = Math.round(widget.y / dy);
      if (widget.column === column && widget.row === row) return;
      widget.column = column;
      widget.row = row;
      setDrag({ id: state.item!.id, x: widget.x, y: widget.y, live: true });
    });
  }

  function snap(id: string, x: number, y: number) {
    const source = cells.find((cell) => cell.item.id === id);
    if (!source || !dx || !dy) return;
    const column = Math.max(0, Math.min(columns - source.width, source.column + Math.round(x / dx)));
    const row = Math.max(0, Math.min(rows - source.height, source.row + Math.round(y / dy)));
    if (source.page === page && source.column === column && source.row === row) return;
    const moved = dropOnPage(cells, source, page, column, row, columns, rows);
    return { target: { ...source, page, column, row }, moved };
  }
  const hint = drag && onPageLayoutChange && snap(drag.id, drag.x, drag.y);

  function groupTarget(id: string, x: number, y: number) {
    if (!onGroup || groupMembers?.has(id)) return;
    const source = cells.find((cell) => cell.item.id === id);
    if (!source || source.item.kind === 'widget' || source.item.disabled) return;
    return cells.find(
      (cell) =>
        cell.page === page &&
        cell !== source &&
        !cell.item.disabled &&
        cell.item.kind !== 'widget' &&
        Math.hypot(
          Math.max(
            0,
            Math.abs((cell.column + (cell.width - 1) / 2 - source.column) * dx - x) - ((cell.width - 1) * dx) / 2,
          ),
          Math.max(
            0,
            Math.abs((cell.row + (cell.height - 1) / 2 - source.row) * dy - y) - ((cell.height - 1) * dy) / 2,
          ),
        ) <=
          iconSize * 0.48,
    )?.item.id;
  }
  const candidate = drag && groupTarget(drag.id, drag.x, drag.y);
  useEffect(() => {
    if (!candidate) return;
    const timer = window.setTimeout(() => setReady(candidate), 450);
    return () => {
      window.clearTimeout(timer);
      setReady(undefined);
    };
  }, [candidate, page, drag?.id]);
  const grouping = candidate && ready === candidate;

  function snapshot(moved: typeof cells = []) {
    const changed = new Map(moved.map((cell) => [cell.item.id, cell]));
    const next = pages.map((ids) => ids.filter((id) => !changed.has(id)));
    if (page === count && moved.length) next.push([]);
    for (const cell of moved) next[cell.page]!.push(cell.item.id);
    const visible = new Set(cells.map((cell) => cell.item.id));
    const anchors = cells.map((cell) => {
      const { column, row } = changed.get(cell.item.id) ?? cell;
      return { id: cell.item.id, column, row };
    });
    const hidden = positions?.filter(({ id }) => !visible.has(id)) ?? [];
    return { pages: next, home, positions: [...anchors, ...hidden] };
  }
  function commitDrop(moved: typeof cells) {
    const pruned = pruneEmptyPages(snapshot(moved), page);
    if (pruned.page !== page) setIndex(pruned.page);
    onPageLayoutChange?.(pruned.layout);
  }

  function transferAt(x: number, y: number, source?: string) {
    if (!onGroupTransfer || !source || !viewport.current) return;
    const rect = viewport.current.getBoundingClientRect();
    return cells.find((cell) => {
      if (cell.page !== page || cell.item.id === source || !groupMembers?.has(cell.item.id)) return false;
      const box = bounds(cell);
      const localX = x - rect.left + page * size.width - box.left;
      const localY = y - rect.top - box.top;
      return localX >= 0 && localX < box.width && localY >= 0 && localY < box.height;
    })?.item.id;
  }

  function dropMember(member: string, source: string, x: number, y: number) {
    const rect = viewport.current?.getBoundingClientRect();
    if (!rect || x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return;
    const other = transferAt(x, y, source);
    if (other) {
      onGroupTransfer?.(member, source, other, snapshot());
      return;
    }
    const column = Math.max(0, Math.min(columns - 1, Math.floor((x - rect.left - insetX) / dx)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor((y - rect.top - insetY) / dy)));
    onGroupMemberMove?.(member, source, { page, column, row }, snapshot());
  }

  function destination(event: PointerEvent<HTMLElement>) {
    const rect = viewport.current!.getBoundingClientRect();
    const col = (event.clientX - rect.left - insetX) / dx;
    const row = (event.clientY - rect.top - insetY) / dy;
    const visible = cells.filter((cell) => cell.page === page);
    return (
      visible.find(
        (cell) =>
          col >= cell.column && col < cell.column + cell.width && row >= cell.row && row < cell.row + cell.height,
      ) ?? visible.at(-1)
    );
  }

  function place(id: string, target: number, before?: string) {
    if (!onPageLayoutChange || target < 0 || target > count || before === id) return;
    if (!items.some((item) => item.id === id && !item.disabled)) return;
    const next = pages.map((ids) => ids.filter((key) => key !== id));
    if (target === count) next.push([]);
    const ids = next[target]!;
    const at = before ? ids.indexOf(before) : -1;
    ids.splice(at < 0 ? ids.length : at, 0, id);
    const raw = { pages: next, home, positions: positions?.filter((pos) => pos.id !== id) };
    const { layout } = pruneEmptyPages(raw, target);
    const result = arrangePages(items, columns, rows, layout);
    setIndex(result.cells.find((cell) => cell.item.id === id)?.page ?? 0);
    onPageLayoutChange(layout);
  }

  useImperativeHandle(actionsRef, () => ({
    page,
    count,
    home,
    empty: pages[page]?.length === 0,
    snapshot: snapshot(),
    moveItem: place,
    dropMember,
    add(direction) {
      if (count >= 512) return;
      const at = page + (direction > 0 ? 1 : 0);
      const next = pages.slice();
      next.splice(at, 0, []);
      setIndex(at);
      onPageLayoutChange?.({ pages: next, positions, home: home >= at ? home + 1 : home });
    },
    move(direction) {
      const at = page + direction;
      if (!pages[at] || !pages[page]) return;
      const next = pages.slice();
      next.splice(at, 0, ...next.splice(page, 1));
      setIndex(at);
      onPageLayoutChange?.({ pages: next, positions, home: next.indexOf(pages[home]!) });
    },
    setHome() {
      setIndex(page);
      onPageLayoutChange?.({ pages, positions, home: page });
    },
    removeEmpty() {
      if (count < 2 || pages[page]?.length !== 0) return;
      const next = pages.filter((_, i) => i !== page);
      const at = Math.min(page, next.length - 1);
      setIndex(at);
      onPageLayoutChange?.({ pages: next, positions, home: home === page ? at : home > page ? home - 1 : home });
    },
  }));

  function reorder(id: string, to: number) {
    const ids = cells.map(({ item }) => item.id);
    const from = ids.indexOf(id);
    if (from < 0 || from === to || to < 0 || to >= ids.length) return;
    ids.splice(from, 1);
    ids.splice(to, 0, id);
    if (!onOrderChange || items[from]?.disabled) return;
    const reordered = [...items];
    reordered.splice(to, 0, ...reordered.splice(from, 1));
    const destinationPage = desktopPages(reordered, columns, rows)[to]?.page;
    if (destinationPage !== undefined) setIndex(destinationPage);
    onOrderChange(ids);
  }

  function up(event: PointerEvent<HTMLElement>) {
    const state = gesture.current;
    if (!state || state.pointer !== event.pointerId) return;
    cancel();
    const travelX = event.clientX - state.x;
    const travelY = event.clientY - state.y;
    if (state.mode === 'vertical') {
      if (Math.abs(travelY) >= 64 && Math.abs(travelY) > Math.abs(travelX) * 1.5)
        onBackgroundSwipe?.(travelY < 0 ? 'up' : 'down');
    } else if (state.mode === 'swipe' || (
      state.mode === 'pending' && event.pointerType === 'touch' && !state.widget?.handle &&
      Math.abs(travelX) > Math.abs(travelY) * 1.05 && Math.abs(travelX) >= 24
    )) {
      // Fast flicks may deliver only down/up. Keep the direction locked once tracking starts.
      blockClick.current = true;
      const distance = Math.abs(travelX);
      const touch = event.pointerType === 'touch';
      const flick = touch && distance >= 24 && distance >= (event.timeStamp - state.started) * 0.3;
      const threshold = touch ? Math.min(56, size.width * 0.12) : Math.min(80, size.width * 0.15);
      if ((touch || distance > Math.abs(travelY)) && (flick || distance > threshold))
        turn(-Math.sign(travelX));
    } else if (state.mode === 'held' && state.item) {
      blockClick.current = true;
      onItemContextMenu?.(state.item, { x: state.x, y: state.y });
    } else if (state.mode === 'drag' && state.item) {
      if (state.groupId && state.grid) {
        const hit = memberAt(state.grid, event.clientX, event.clientY);
        if (hit !== undefined) {
          if (hit && hit !== state.item.id) onGroupReorder?.(state.groupId, state.item.id, hit);
          return;
        }
        dropMember(state.item.id, state.groupId, event.clientX, event.clientY);
        return;
      }
      if (
        candidate &&
        grouping &&
        candidate === groupTarget(state.item.id, travelX, travelY)
      ) {
        const sourceCell = cells.find((cell) => cell.item.id === state.item!.id);
        const targetMembers = groupMembers?.get(candidate);
        if (sourceCell && (!targetMembers || targetMembers.length < 256)) {
          const emptyBefore = pages
            .slice(0, page)
            .filter((ids, i) => ids.length === 0 || (i === sourceCell.page && ids.length === 1)).length;
          if (emptyBefore > 0) setIndex((value) => Math.max(0, (value ?? home) - emptyBefore));
        }
        onGroup?.(state.item.id, candidate, snapshot());
        return;
      }
      if (onPageLayoutChange) {
        const drop = snap(state.item.id, travelX, travelY);
        if (drop?.moved) commitDrop(drop.moved);
      } else {
        const target = destination(event);
        if (target) reorder(state.item.id, cells.indexOf(target));
      }
    } else if (state.mode === 'pending') {
      const targetCell = state.item ? cells.find((cell) => cell.item.id === state.item!.id) : undefined;
      setSelectedId(canSelectCell(targetCell) ? targetCell!.item.id : null);
    }
  }
  return (
    <section
      ref={root}
      className="ds-desktop-pager"
      aria-label={label}
      tabIndex={0}
      onContextMenuCapture={(event) => {
        if (gesture.current?.phoneIcon || gesture.current?.widget) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onContextMenu={() => {
        if (!gesture.current?.item) cancel();
      }}
      onPointerDownCapture={(event) => {
        if (event.pointerType === 'touch' && (event.target as Element).closest('[data-widget-grid-item]')) down(event);
      }}
      onPointerDown={(event) => {
        if (gesture.current?.pointer !== event.pointerId) down(event);
      }}
      onPointerMoveCapture={move}
      onPointerUpCapture={up}
      onPointerCancelCapture={cancel}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) cancel();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'touch' && !event.currentTarget.hasPointerCapture(event.pointerId)) cancel();
      }}
      onDragStart={(event) => {
        if (gesture.current) event.preventDefault();
      }}
      onMouseDownCapture={(event) => {
        // 触屏松手后补发的 mousedown 会把焦点移回控件，长按打开的菜单随即失焦关闭。
        if (blockClick.current) event.preventDefault();
      }}
      onClickCapture={(event) => {
        if (blockClick.current && event.detail) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') {
          if (gesture.current) return cancel();
          if (activeSelectedId) setSelectedId(null);
          return;
        }
        const target = event.target as HTMLElement;
        if (target.closest(controls) && !target.matches('[data-page-dot]')) return;
        if (event.ctrlKey || event.metaKey) return;
        if (
          event.altKey &&
          onPageLayoutChange &&
          ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
        ) {
          const id = target.closest<HTMLElement>('[data-pad-id]')?.dataset.padId;
          if (!id || !items.some((item) => item.id === id && !item.disabled)) return;
          event.preventDefault();
          const member = target.closest<HTMLElement>('[data-pad-group-member]');
          const source = member?.dataset.padGroupMember;
          if (source && member?.parentElement) {
            const next = adjacentMember(member.parentElement, source, event.key);
            if (next) onGroupReorder?.(id, source, next);
            return;
          }
          const drop = snap(
            id,
            event.key === 'ArrowLeft' ? -dx : event.key === 'ArrowRight' ? dx : 0,
            event.key === 'ArrowUp' ? -dy : event.key === 'ArrowDown' ? dy : 0,
          );
          if (drop?.moved) commitDrop(drop.moved);
          return;
        }
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        const id = target.closest<HTMLElement>('[data-pad-id]')?.dataset.padId;
        event.preventDefault();
        if (event.altKey && id) {
          reorder(id, cells.findIndex(({ item }) => item.id === id) + direction);
          return;
        }
        event.currentTarget.focus({ preventScroll: true });
        turn(direction);
      }}
    >
      <div className="ds-pager-viewport" ref={viewport}>
        <div
          className="ds-pager-track"
          ref={track}
          data-moving={!!drag || undefined}
          style={{ transform: `translate3d(calc(${-page * 100}% + var(--swipe-x, 0px)),0,0)` }}
        >
          {onBackgroundSwipe && (
            <div aria-hidden="true" className="ds-pager-touch-area" style={{ left: page * size.width }} />
          )}
          {hint && !grouping && (
            <div
              className="ds-pager-preview"
              aria-hidden="true"
              data-blocked={!hint.moved || undefined}
              style={bounds(hint.target)}
            />
          )}
          {cells.map((cell) => {
            const { item, page: p } = cell;
            const widget = item.kind === 'widget';
            const moving = drag?.id === item.id;
            const target = grouping && candidate === item.id;
            const members = groupMembers?.get(item.id);
            const expanded = members && (cell.width > 1 || cell.height > 1);
            const current = members ?? [item];
            const icons = target
              ? [...(expanded ? current : current.slice(0, 3)), cells.find((c) => c.item.id === drag?.id)!.item]
              : members;
            // Only the outer footprint is fixed. Include the pending drop in the preview grid.
            const iconCount = icons?.length ?? 0;
            const { columns: groupColumns, rows: groupRows } = groupMemberGrid(cell.width, cell.height, iconCount);
            return (
              <div
                key={item.id}
                data-pad-id={item.id}
                data-pad-group={groupMembers?.has(item.id) ? item.id : undefined}
                inert={p !== page && !moving}
                className={widget ? 'ds-pager-cell ds-grid-desktop-widget-slot' : 'ds-pager-cell'}
                data-widget-grid-item={widget || undefined}
                data-widget-shape={widget ? item.shape : undefined}
                data-selected={activeSelectedId === item.id || undefined}
                data-desktop-interactive=""
                data-dragging={moving || undefined}
                data-grouping={target || transferTarget === item.id ? 'target' : moving && grouping ? 'source' : undefined}
                tabIndex={widget ? 0 : undefined}
                aria-label={widget ? item.label : undefined}
                style={{
                  ...bounds(cell),
                  transform: moving
                    ? drag.live
                      ? `translate3d(${(page - p) * size.width}px, 0, 0)`
                      : `translate(${drag.x + (page - p) * size.width}px, ${drag.y}px)`
                    : undefined,
                }}
                onClick={(event) => {
                  // Taps inside a sandboxed page never reach the pager; the host replays them as click() on the card.
                  if (!widget || event.detail || event.defaultPrevented || (event.target as Element).closest(controls)) return;
                  if (canSelectCell(cell)) setSelectedId(item.id);
                }}
                onContextMenu={(event) => {
                  if (
                    event.defaultPrevented ||
                    item.disabled ||
                    !onItemContextMenu ||
                    (item.shape === 'bar'
                      ? // 触屏长按输入框保留系统的粘贴菜单。
                        (event.nativeEvent as globalThis.PointerEvent).pointerType === 'touch' &&
                        (event.target as Element).closest('input')
                      : (event.target as Element).closest(controls))
                  )
                    return;
                  event.preventDefault();
                  if (gesture.current?.mode === 'held' || gesture.current?.mode === 'drag') return;
                  cancel();
                  onItemContextMenu(item, { x: event.clientX, y: event.clientY });
                }}
              >
                {(widget || expanded) && canDrag && !item.disabled && (
                  <span className="ds-desktop-grip" data-widget-drag-handle="true" aria-hidden="true" />
                )}
                {(widget || members) && !item.disabled && item.resize && (
                  <WidgetResizeGrip item={item} group={!!members} cols={cell.width} maxCols={columns - cell.column} />
                )}
                {widget ? (
                  item.content
                ) : expanded && icons ? (
                  <FolderPanel
                    className="ds-pager-folder ds-pager-folder-large ds-widget-frame"
                    data-single-row={cell.height === 1 || undefined}
                    liquid={liquid}
                    data-card-material={glassMaterial}
                    role="group"
                    aria-label={item.label}
                    style={{
                      gridTemplateColumns: `repeat(${groupColumns}, minmax(0,1fr))`,
                      gridTemplateRows: `repeat(${groupRows}, minmax(0,1fr)) auto`,
                    }}
                    onClick={(event) => {
                      if (event.target === event.currentTarget) onOpen?.(item);
                    }}
                  >
                    {icons.map((icon) => (
                      <div
                        key={icon.id}
                        data-pad-group-member={icon.id}
                        data-sort-target={sortTarget === icon.id || undefined}
                        data-dragging={dragMember?.item.id === icon.id || undefined}
                        className="ds-pager-folder-member"
                      >
                        <AppIcon
                          {...icon.app}
                          variant="desktop"
                          size={undefined}
                          iconSize={undefined}
                          label={icon.label}
                          unreadCount={icon.unreadCount}
                          attention={icon.attention}
                          onClick={() => onOpen?.(icon)}
                          onOpen={() => onOpen?.(icon)}
                        />
                      </div>
                    ))}
                    <div
                      className="ds-pager-folder-name"
                      role="button"
                      tabIndex={0}
                      onClick={() => onOpen?.(item)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onOpen?.(item);
                        }
                      }}
                    >
                      <span>{item.label}</span>
                    </div>
                  </FolderPanel>
                ) : (
                  <AppIcon
                    {...item.app}
                    variant="desktop"
                    size={iconSize}
                    label={item.label}
                    unreadCount={item.unreadCount}
                    attention={item.attention}
                    unreadLabel={item.unreadLabel}
                    aria-disabled={item.disabled || undefined}
                    tabIndex={item.disabled ? -1 : 0}
                    onClick={(event) => {
                      if (!item.disabled && event.detail <= 1) onOpen?.(item);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        if (!item.disabled && !event.repeat) onOpen?.(item);
                      }
                    }}
                  >
                    {icons && (
                      <div
                        className="ds-pager-folder ds-widget-frame"
                        data-liquid-panel={liquid || undefined}
                        data-card-material={glassMaterial}
                      >
                        {icons.slice(0, 4).map((icon) => (
                          <AppIcon
                            key={icon.id}
                            {...icon.app}
                            cornerMark={undefined}
                            size={undefined}
                            iconSize={undefined}
                          />
                        ))}
                      </div>
                    )}
                  </AppIcon>
                )}
              </div>
            );
          })}
          {drag &&
            dragMember &&
            (() => {
              if (!cells.some((cell) => cell.item.id === dragMember.groupId)) return null;
              const item = dragMember.item;
              return (
                <div
                  className="ds-pager-group-drag-ghost"
                  aria-hidden="true"
                  style={{
                    left: page * size.width + dragMember.left,
                    top: dragMember.top,
                    width: dragMember.width,
                    height: dragMember.height,
                    transform: `translate3d(${drag.x}px, ${drag.y}px, 0)`,
                  }}
                >
                  <AppIcon {...item.app} variant="desktop" size={iconSize} label={item.label} />
                </div>
              );
            })()}
        </div>
      </div>
      {(count > 1 || preview) && (
        <div className="ds-pager-dots" data-desktop-interactive="">
          {Array.from({ length: preview ? count + 1 : count }, (_, number) => (
            <button
              type="button"
              key={number}
              data-page-dot=""
              data-home={(number === home && !!pageLayout) || undefined}
              aria-label={pageLabel(number + 1, preview ? count + 1 : count)}
              aria-current={number === page ? 'page' : undefined}
              onClick={() => setIndex(number)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
