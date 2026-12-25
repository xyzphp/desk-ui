import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { useControllable } from '../foundation/useControllable';
import { usePointerGesture, type PointerPoint } from '../foundation/usePointerGesture';
import { gridBounds, movePlacement, normalizeLayout, type GridPlacement } from './gridPlacement';
import {
  desktopGridGeometry,
  desktopIconRect,
  fillDesktopRows,
  moveDesktopIcon,
  moveWidgetWithAutoArrangedIcons,
  normalizeAutoArrangedDesktop,
  normalizeDesktopIcons,
  reorderDesktopIconsAroundWidgets,
  type DesktopIconLayoutOptions,
} from './desktopIconPlacement';
import { desktopIconGroup, moveDesktopIconGroup, type DesktopIconGroup } from './desktopIconGroup';
import { clampDesktopPoint } from './desktopPlacementSearch';
import { groupBounds } from './sharedAppGroups';

export interface GridLayoutLabels {
  move: (title: string) => string;
  position: (title: string, column: number, row: number) => string;
  pixelPosition: (title: string, x: number, y: number) => string;
  groupPosition: (count: number) => string;
  blocked: string;
  cancelled: string;
  instructions: string;
  front: string;
  overflow: (count: number) => string;
}
export interface GridLayoutOptions {
  layout?: readonly GridPlacement[];
  defaultLayout?: readonly GridPlacement[];
  onLayoutChange?: (layout: GridPlacement[]) => void;
  columns?: number;
  rows?: number;
  rowHeight?: number;
  disabled?: boolean;
}
interface DragSession {
  id: string;
  title: string;
  signature: string;
  start: PointerPoint;
  canvas: PointerPoint;
  column: number;
  row: number;
  cellWidth: number;
  canvasWidth: number;
  scrollLeft: number;
  scrollTop: number;
  group?: DesktopIconGroup;
  widget?: HTMLElement;
}
const dragThreshold = 4;
/** 图标与卡片共用布局模型。拖动只修改预览，取消不触发宿主回调。 */
export function useGridLayout(
  items: readonly {
    id: string;
    disabled?: boolean;
    width?: number;
    height?: number;
    kind?: 'icon' | 'widget';
    fill?: boolean;
  }[],
  options: GridLayoutOptions,
  root: RefObject<HTMLElement | null>,
  overlap: boolean,
  labels: GridLayoutLabels,
  desktop?: DesktopIconLayoutOptions,
  grouping?: {
    canCombine: (source: string, target: string) => boolean;
    canAddMany?: (sources: ReadonlySet<string>, target: string) => boolean;
    isGroup: (id: string) => boolean;
    combine: (source: string, target: string, layout: GridPlacement[], sources: ReadonlySet<string>) => void;
  },
) {
  const { layout, defaultLayout = [], onLayoutChange, disabled } = options;
  const { columns, rows, rowHeight: requestedRowHeight } = options;
  const placementMode = desktop?.placementMode;
  const autoArrange = desktop?.autoArrange === true;
  const iconSize = desktop?.iconSize;
  const canvasWidth = desktop?.canvasWidth;
  const minCanvasHeight = desktop?.minCanvasHeight;
  const locked = new Set(items.filter((item) => item.disabled).map((item) => item.id));
  const widgetIds = useMemo(
    () => new Set(items.filter((item) => item.kind === 'widget').map((item) => item.id)),
    [items],
  );
  const geometry = useMemo(
    () =>
      placementMode &&
      desktopGridGeometry(
        { placementMode, iconSize: iconSize!, canvasWidth, minCanvasHeight },
        columns,
        rows,
        requestedRowHeight,
      ),
    [placementMode, iconSize, canvasWidth, minCanvasHeight, columns, rows, requestedRowHeight],
  );
  const bounds = useMemo(() => geometry ?? gridBounds(columns, rows), [geometry, columns, rows]);
  const rowHeight =
    geometry?.stepY ?? (Number.isFinite(requestedRowHeight) ? Math.max(80, Math.min(400, requestedRowHeight!)) : 112);
  const [source, setSource] = useControllable<readonly GridPlacement[]>(layout, defaultLayout, (next) =>
    onLayoutChange?.([...next]),
  );
  const entries = useMemo(() => {
    const ids = items.map((item) => item.id);
    const sizeMap = new Map<string, { width?: number; height?: number }>();
    items.forEach((item) => {
      if (item.width !== undefined || item.height !== undefined) {
        sizeMap.set(item.id, { width: item.width, height: item.height });
      }
    });
    if (!geometry) return normalizeLayout(ids, source, bounds, overlap);
    const iconIds = ids.filter((id) => !widgetIds.has(id));
    const widgets = ids.filter((id) => widgetIds.has(id));
    const placed = autoArrange
      ? normalizeAutoArrangedDesktop(iconIds, widgets, source, geometry, sizeMap)
      : normalizeDesktopIcons(ids, source, geometry, sizeMap);
    const filling = new Set(items.filter((item) => item.fill).map((item) => item.id));
    return filling.size ? fillDesktopRows(placed, filling, geometry) : placed;
  }, [items, source, geometry, bounds, overlap, autoArrange, widgetIds]);
  const layoutKey = JSON.stringify(entries);
  const signature = JSON.stringify([entries, [...locked], geometry]);
  const [preview, setPreview] = useState<GridPlacement | null>(null);
  const [drag, setDrag] = useState<{ ids: ReadonlySet<string>; offset: PointerPoint } | null>(null);
  const draggedId = useRef<string | undefined>(undefined);
  const [groupTarget, setGroupTarget] = useState('');
  const [groupSources, setGroupSources] = useState<ReadonlySet<string>>();
  const hover = useRef<{ id: string; timer: ReturnType<typeof setTimeout>; ready: boolean } | null>(null);
  useEffect(() => () => {
    if (hover.current) clearTimeout(hover.current.timer);
  }, []);
  function hoverOver(id: string) {
    if (id === (hover.current?.id ?? '')) return;
    if (hover.current) clearTimeout(hover.current.timer);
    hover.current = null;
    setGroupTarget('');
    if (!id) return;
    const timer = setTimeout(() => {
      if (hover.current?.id !== id) return;
      hover.current.ready = true;
      setGroupTarget(id);
    }, 450);
    hover.current = { id, timer, ready: false };
  }
  function targetAt(session: DragSession, point: PointerPoint) {
    const sources = session.group?.ids;
    if (!geometry || !grouping || !sources || !root.current) return '';
    const rect = root.current.getBoundingClientRect();
    const x = point.x - rect.left;
    const y = point.y - rect.top;
    return entries.find((entry) => {
      if (sources.has(entry.id) || locked.has(entry.id)) return false;
      const isGroup = grouping.isGroup(entry.id);
      if (sources.size > 1 && !isGroup) return false;
      const box = desktopIconRect(entry, geometry);
      const area = isGroup
        ? groupBounds({ left: box.x, top: box.y, width: box.width, height: box.height }, entry.width, entry.height)
        : { width: box.width * 0.64, height: box.width * 0.64 };
      if (Math.abs(x - box.x - box.width / 2) > area.width / 2 || Math.abs(y - box.y - box.height / 2) > area.height / 2) return false;
      return sources.size > 1 ? grouping.canAddMany?.(sources, entry.id) : grouping.canCombine(session.id, entry.id);
    })?.id ?? '';
  }
  const widgetDrag = useRef<{
    nodes: { node: HTMLElement; zIndex: string }[];
    point: PointerPoint;
    frame?: number;
    cell?: string;
  } | null>(null);
  const endWidgetDrag = () => {
    const active = widgetDrag.current;
    if (!active) return;
    if (active.frame !== undefined) cancelAnimationFrame(active.frame);
    for (const item of active.nodes) {
      item.node.style.removeProperty('transform');
      item.node.style.zIndex = item.zIndex;
      delete item.node.dataset.dragging;
    }
    widgetDrag.current = null;
  };
  useEffect(() => endWidgetDrag, []);
  const [message, setMessage] = useState('');
  const validSession = (session: DragSession) =>
    session.signature === signature &&
    !disabled &&
    !!root.current &&
    Math.abs(root.current.clientWidth - session.canvasWidth) < 0.5;
  const offsetOf = (session: DragSession, point: PointerPoint) => {
    const rect = root.current?.getBoundingClientRect();
    return {
      x:
        point.x -
        session.start.x +
        session.canvas.x -
        (rect?.left ?? session.canvas.x) +
        (root.current?.scrollLeft ?? 0) -
        session.scrollLeft,
      y:
        point.y -
        session.start.y +
        session.canvas.y -
        (rect?.top ?? session.canvas.y) +
        (root.current?.scrollTop ?? 0) -
        session.scrollTop,
    };
  };
  const moveTo = (id: string, column: number, row: number) =>
    geometry
      ? moveDesktopIcon(entries, id, column, row, geometry)
      : movePlacement(entries, id, Math.round(column), Math.round(row), bounds, overlap);
  const candidate = (session: DragSession, offset: PointerPoint) => {
    if (geometry && autoArrange && widgetIds.has(session.id)) {
      return moveWidgetWithAutoArrangedIcons(
        entries,
        session.id,
        widgetIds,
        session.column + offset.x / session.cellWidth,
        session.row + offset.y / rowHeight,
        geometry,
      );
    }
    if (geometry && autoArrange && session.group) {
      const moving = entries.filter((entry) => session.group!.ids.has(entry.id));
      const x = Math.min(...moving.map((entry) => entry.column)) + offset.x / geometry.stepX;
      const y = Math.min(...moving.map((entry) => entry.row)) + offset.y / geometry.stepY;
      return reorderDesktopIconsAroundWidgets(entries, session.group.ids, widgetIds, x, y, geometry);
    }
    if (geometry && session.group && session.group.ids.size > 1)
      return moveDesktopIconGroup(entries, session.group, offset, geometry);
    return moveTo(session.id, session.column + offset.x / session.cellWidth, session.row + offset.y / rowHeight);
  };
  const moved = (session: DragSession, point: PointerPoint) =>
    draggedId.current === session.id ||
    Math.hypot(point.x - session.start.x, point.y - session.start.y) >= dragThreshold;
  const commit = (next: GridPlacement[] | null, title: string, id: string, count = 1) => {
    if (!next) {
      setMessage(labels.blocked);
      return;
    }
    const entry = next.find((item) => item.id === id)!;
    const changed = JSON.stringify(next) !== layoutKey;
    if (changed) setSource(next);
    if (count > 1) {
      setMessage(changed ? labels.groupPosition(count) : '');
      return;
    }
    if (geometry?.mode === 'free') {
      const { x, y } = desktopIconRect(entry, geometry);
      setMessage(labels.pixelPosition(title, x, y));
    } else setMessage(labels.position(title, entry.column + 1, entry.row + 1));
  };
  const gesture = usePointerGesture<DragSession>({
    move: (session, point) => {
      if (session.widget && session.group && geometry) {
        if (!moved(session, point)) {
          hoverOver('');
          return;
        }
        if (grouping && !widgetIds.has(session.id)) hoverOver(targetAt(session, point));
        if (draggedId.current !== session.id) root.current?.ownerDocument.getSelection()?.removeAllRanges();
        draggedId.current = session.id;
        const group = session.group;
        if (!widgetDrag.current) {
          if (grouping) setGroupSources(group.ids);
          const targets =
            group.ids.size > 1 && root.current
              ? Array.from(root.current.querySelectorAll<HTMLElement>('[data-selection-id]')).filter(
                  (node) => node.parentElement === root.current && group.ids.has(node.dataset.selectionId!),
                )
              : [session.widget];
          widgetDrag.current = {
            nodes: (targets.length ? targets : [session.widget]).map((node) => ({
              node,
              zIndex: node.style.zIndex,
            })),
            point,
          };
        }
        const pending = widgetDrag.current;
        pending.point = point;
        if (pending.frame !== undefined) return;
        pending.frame = requestAnimationFrame(() => {
          pending.frame = undefined;
          if (!validSession(session)) {
            gesture.cancel();
            return;
          }
          // Keep motion off the React render path. Only the snapped outline needs a layout update.
          const offset = clampDesktopPoint(offsetOf(session, pending.point), group.limits);
          const { x, y } = offset;
          for (const item of pending.nodes) {
            if (!item.node.dataset.dragging) {
              item.node.dataset.dragging = 'true';
              item.node.style.zIndex = '10002';
            }
            item.node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          }
          if (group.ids.size > 1) {
            setPreview(null);
            return;
          }
          const column = session.column + x / geometry.stepX;
          const row = session.row + y / geometry.stepY;
          const cell = geometry.mode === 'grid'
            ? `${Math.round(column)}:${Math.round(row)}`
            : `${Math.round(x / 8)}:${Math.round(y / 8)}`;
          if (cell === pending.cell) return;
          pending.cell = cell;
          const next = candidate(session, offset)?.find((entry) => entry.id === session.id) ?? null;
          setPreview((current) => current?.column === next?.column && current?.row === next?.row ? current : next);
        });
        return;
      }
      if (!validSession(session)) {
        gesture.cancel();
        return;
      }
      if (geometry && !moved(session, point)) {
        hoverOver('');
        return;
      }
      const offset = offsetOf(session, point);
      if (session.group) {
        if (draggedId.current !== session.id) root.current?.ownerDocument.getSelection()?.removeAllRanges();
        draggedId.current = session.id;
        const clamped = clampDesktopPoint(offset, session.group.limits);
        setDrag({
          ids: session.group.ids,
          offset: clamped,
        });
        if (session.group.ids.size === 1) {
          const next = candidate(session, clamped);
          setPreview(next?.find((entry) => entry.id === session.id) ?? null);
        } else {
          setPreview(null);
        }
      } else {
        const next = candidate(session, offset);
        setPreview(next?.find((entry) => entry.id === session.id) ?? null);
        setMessage(next ? '' : labels.blocked);
      }
    },
    finish: (session, point) => {
      const target = hover.current?.ready ? hover.current.id : '';
      hoverOver('');
      setGroupSources(undefined);
      endWidgetDrag();
      setPreview(null);
      setDrag(null);
      if (geometry && !moved(session, point)) return;
      if (geometry) draggedId.current = session.id;
      if (target && session.group && validSession(session) && target === targetAt(session, point)) {
        grouping?.combine(session.id, target, entries, session.group.ids);
        return;
      }
      if (validSession(session))
        commit(candidate(session, offsetOf(session, point)), session.title, session.id, session.group?.ids.size);
    },
    cancel: () => {
      hoverOver('');
      setGroupSources(undefined);
      endWidgetDrag();
      setPreview(null);
      setDrag(null);
      setMessage(labels.cancelled);
    },
  });
  const { cancel } = gesture;
  useEffect(() => {
    cancel();
  }, [signature, disabled, bounds.columns, bounds.rows, rowHeight, cancel]);
  function pointerDown(event: PointerEvent<HTMLElement>, id: string, title: string, selected: readonly string[] = []) {
    const entry = entries.find((item) => item.id === id);
    const element = root.current;
    if (!entry || !element || event.defaultPrevented || disabled || locked.has(id)) return;
    const canvasWidth = element.clientWidth;
    if (canvasWidth <= 0) return;
    const cellWidth = geometry?.stepX ?? canvasWidth / bounds.columns;
    const rect = element.getBoundingClientRect();
    const isWidget = widgetIds.has(id);
    const additive = event.ctrlKey || event.metaKey || event.shiftKey;
    const requested = new Set(
      autoArrange
        ? !isWidget && (additive || selected.includes(id))
          ? [...selected.filter((itemId) => !widgetIds.has(itemId)), id]
          : [id]
        : additive || selected.includes(id)
          ? [...selected, id]
          : [id],
    );
    const dragIds = new Set(
      entries.filter((item) => requested.has(item.id) && !locked.has(item.id)).map((item) => item.id),
    );
    if (
      gesture.start(event, {
        id,
        title,
        signature,
        start: { x: event.clientX, y: event.clientY },
        canvas: { x: rect.left, y: rect.top },
        column: entry.column,
        row: entry.row,
        cellWidth,
        canvasWidth,
        scrollLeft: element.scrollLeft,
        scrollTop: element.scrollTop,
        group: geometry && desktopIconGroup(entries, dragIds, geometry),
        widget: event.currentTarget.hasAttribute('data-widget-grid-item')
          ? event.currentTarget
          : grouping ? event.currentTarget.parentElement ?? undefined : undefined,
      })
    ) {
      event.stopPropagation();
      event.currentTarget.focus({ preventScroll: true });
      draggedId.current = undefined;
      if (geometry) setMessage('');
      else setPreview(entry);
    }
  }
  function keyDown(event: KeyboardEvent<HTMLElement>, id: string, title: string) {
    if (event.key === 'Escape') {
      if (gesture.cancel()) {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    if (!event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing || disabled) return;
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const delta = directions[event.key];
    const entry = entries.find((item) => item.id === id);
    if (!delta || !entry || locked.has(id)) return;
    event.preventDefault();
    event.stopPropagation();
    gesture.cancel();
    commit(
      geometry && autoArrange
        ? widgetIds.has(id)
          ? moveWidgetWithAutoArrangedIcons(
              entries,
              id,
              widgetIds,
              entry.column + delta[0],
              entry.row + delta[1],
              geometry,
            )
          : reorderDesktopIconsAroundWidgets(
              entries,
              new Set([id]),
              widgetIds,
              entry.column + delta[0],
              entry.row + delta[1],
              geometry,
              delta[0] < 0 || delta[1] < 0,
            )
        : moveTo(id, entry.column + delta[0], entry.row + delta[1]),
      title,
      id,
    );
  }
  function bringToFront(id: string) {
    if (disabled || locked.has(id) || !entries.some((entry) => entry.id === id)) return;
    gesture.cancel();
    const ordered = [...entries].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)).filter((entry) => entry.id !== id);
    ordered.push(entries.find((entry) => entry.id === id)!);
    const ranks = new Map(ordered.map((entry, index) => [entry.id, index]));
    const next = entries.map((entry) => ({ ...entry, zIndex: ranks.get(entry.id)! }));
    if (JSON.stringify(next) !== layoutKey) setSource(next);
  }
  const styleOf = (entry: GridPlacement): CSSProperties => {
    if (geometry) {
      const { x, y, width, height } = desktopIconRect(entry, geometry);
      const box = { left: x, top: y, width, height };
      const group = grouping?.isGroup(entry.id) && widgetIds.has(entry.id);
      return { ...(group ? groupBounds(box, entry.width, entry.height) : box), zIndex: entry.zIndex };
    }
    return {
      left: `${(entry.column / bounds.columns) * 100}%`,
      top: entry.row * rowHeight,
      width: `${((entry.width ?? 1) / bounds.columns) * 100}%`,
      height: (entry.height ?? 1) * rowHeight,
      zIndex: entry.zIndex,
    };
  };
  return {
    entries,
    groupTarget,
    groupSources,
    columns: bounds.columns,
    preview,
    drag,
    wasDragged: (id: string) => draggedId.current === id,
    clearDragClick: () => { draggedId.current = undefined; },
    message,
    pointerDown,
    keyDown,
    bringToFront,
    styleOf,
    height: geometry?.canvasHeight ?? bounds.rows * rowHeight,
    overflow: items.length - entries.length,
  };
}
