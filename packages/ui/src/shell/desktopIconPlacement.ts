import { boundedInteger, type GridPlacement } from './gridPlacement';
import { nearestDesktopPoint, type DesktopPoint } from './desktopPlacementSearch';

export type DesktopIconPlacementMode = 'grid' | 'free';
const gap = 14;
const freeStep = 8;
const clearance = 4;

export function desktopIconPixels(size = 56) {
  return Number.isFinite(size) && size > 0 ? Math.max(24, size) : 56;
}

/** 与原桌面 metrics / grid 保持相同的图标占位和格距。 */
export function desktopIconMetrics(size?: number) {
  const pixels = desktopIconPixels(size);
  const width = Math.max(84, pixels + 28),
    height = pixels + 48;
  return { width, height, gap, stepX: width + gap, stepY: height + gap };
}

export interface DesktopIconLayoutOptions {
  placementMode: DesktopIconPlacementMode;
  autoArrange?: boolean;
  iconSize: number;
  canvasWidth: number | undefined;
  minCanvasHeight?: number;
}

/** 原桌面自动排列按列填充；拖动组按落点插入，其余图标依次补位。 */
export function reorderDesktopIcons(
  entries: readonly GridPlacement[],
  ids: ReadonlySet<string>,
  x: number,
  y: number,
  rows: number,
): GridPlacement[] {
  const moving = entries.filter((entry) => ids.has(entry.id));
  const remaining = entries.filter((entry) => !ids.has(entry.id));
  const column = Math.max(0, Math.floor(x));
  const row = Math.max(0, Math.min(rows - 1, Math.floor(y)));
  remaining.splice(Math.min(remaining.length, column * rows + row), 0, ...moving);
  return remaining.map((entry, index) => ({ ...entry, column: Math.floor(index / rows), row: index % rows }));
}

function overlapsAny(candidate: DesktopIconRect, occupied: readonly DesktopIconRect[]) {
  return occupied.some((item) => desktopIconOverlaps(candidate, item));
}

/** 按列紧凑排列图标，自动跳过已固定小组件占用的格子。 */
export function arrangeDesktopIcons(
  ids: readonly string[],
  fixed: readonly GridPlacement[],
  geometry: DesktopGridGeometry,
  sizes?: ReadonlyMap<string, { width?: number; height?: number }>,
): GridPlacement[] {
  const occupied = fixed.map((item) => desktopIconRect(item, geometry));
  const placed: GridPlacement[] = [];
  for (const id of [...new Set(ids)]) {
    const declared = sizes?.get(id);
    const width = boundedInteger(declared?.width, 1, 1, geometry.columns);
    const height = boundedInteger(declared?.height, 1, 1, geometry.rows);
    let chosen: GridPlacement | null = null;
    for (let column = 0; column < geometry.columns && !chosen; column++) {
      for (let row = 0; row < geometry.rows; row++) {
        const entry: GridPlacement = { id, column, row, width, height, zIndex: 0 };
        const rect = desktopIconRect(entry, geometry);
        if (
          rect.x + rect.width <= geometry.canvasWidth &&
          rect.y + rect.height <= geometry.canvasHeight &&
          !overlapsAny(rect, occupied)
        ) {
          chosen = entry;
          break;
        }
      }
    }
    chosen ??= nearestPlacement({ id, column: 0, row: 0, width, height, zIndex: 0 }, [...fixed, ...placed], geometry);
    if (chosen) {
      placed.push(chosen);
      occupied.push(desktopIconRect(chosen, geometry));
    }
  }
  return placed;
}

/** 自动排列模式：保留小组件已有坐标，只对图标按列紧凑排列并避开小组件。 */
export function normalizeAutoArrangedDesktop(
  iconIds: readonly string[],
  widgetIds: readonly string[],
  source: readonly GridPlacement[],
  geometry: DesktopGridGeometry,
  sizes?: ReadonlyMap<string, { width?: number; height?: number }>,
): GridPlacement[] {
  const savedIds = new Set(source.map((entry) => entry.id));
  const savedWidgetIds = widgetIds.filter((id) => savedIds.has(id));
  const unsavedWidgetIds = widgetIds.filter((id) => !savedIds.has(id));
  const savedWidgets = normalizeDesktopIcons(savedWidgetIds, source, geometry, sizes);
  const allowedIcons = new Set(iconIds);
  const orderedIcons = [...new Set(source.map((entry) => entry.id).filter((id) => allowedIcons.has(id)))];
  iconIds.forEach((id) => {
    if (!orderedIcons.includes(id)) orderedIcons.push(id);
  });
  const arrangedIcons = arrangeDesktopIcons(orderedIcons, savedWidgets, geometry, sizes);
  const unsavedWidgets = normalizeDesktopIcons(unsavedWidgetIds, [], geometry, sizes, [
    ...savedWidgets,
    ...arrangedIcons,
  ]);
  return [...arrangedIcons, ...savedWidgets, ...unsavedWidgets];
}

/** 自动排列时重排图标，跳过并保留固定小组件的位置。 */
export function reorderDesktopIconsAroundWidgets(
  entries: readonly GridPlacement[],
  movingIds: ReadonlySet<string>,
  widgetIds: ReadonlySet<string>,
  x: number,
  y: number,
  geometry: DesktopGridGeometry,
  backward = false,
): GridPlacement[] {
  const widgets = entries.filter((entry) => widgetIds.has(entry.id));
  const icons = entries.filter((entry) => !widgetIds.has(entry.id));
  if (!widgets.length) return reorderDesktopIcons(icons, movingIds, x, y, geometry.rows);
  const moving = icons.filter((entry) => movingIds.has(entry.id));
  const remaining = icons.filter((entry) => !movingIds.has(entry.id));
  const targetCol = Math.max(0, Math.min(geometry.columns - 1, Math.floor(x)));
  const targetRow = Math.max(0, Math.min(geometry.rows - 1, Math.floor(y)));
  const occupied = widgets.map((item) => desktopIconRect(item, geometry));
  let freeBefore = 0;
  let targetBlocked = false;
  for (let col = 0; col <= targetCol; col++) {
    const endRow = col === targetCol ? targetRow : geometry.rows - 1;
    for (let row = 0; row <= endRow; row++) {
      const blocked = overlapsAny(desktopIconRect({ id: '', column: col, row, width: 1, height: 1 }, geometry), occupied);
      if (col === targetCol && row === targetRow) targetBlocked = blocked;
      else if (!blocked) freeBefore += 1;
    }
  }
  const index = Math.min(remaining.length, targetBlocked && backward ? Math.max(0, freeBefore - 1) : freeBefore);
  remaining.splice(index, 0, ...moving);
  const sizes = new Map(icons.map((entry) => [entry.id, { width: entry.width, height: entry.height }]));
  return [...arrangeDesktopIcons(remaining.map((entry) => entry.id), widgets, geometry, sizes), ...widgets];
}

/** 自动排列时移动小组件：仅避开其他小组件，随后让图标绕开小组件重排。 */
export function moveWidgetWithAutoArrangedIcons(
  entries: readonly GridPlacement[],
  id: string,
  widgetIds: ReadonlySet<string>,
  column: number,
  row: number,
  geometry: DesktopGridGeometry,
): GridPlacement[] | null {
  const widgets = entries.filter((entry) => widgetIds.has(entry.id));
  const icons = entries.filter((entry) => !widgetIds.has(entry.id));
  const movedWidgets = moveDesktopIcon(widgets, id, column, row, geometry);
  if (!movedWidgets) return null;
  const sizes = new Map(icons.map((entry) => [entry.id, { width: entry.width, height: entry.height }]));
  return [...arrangeDesktopIcons(icons.map((entry) => entry.id), movedWidgets, geometry, sizes), ...movedWidgets];
}

export function desktopGridGeometry(
  options: DesktopIconLayoutOptions,
  columns?: number,
  rows?: number,
  rowHeight?: number,
) {
  const { width, height, stepX, stepY: defaultStepY } = desktopIconMetrics(options.iconSize);
  const stepY = Number.isFinite(rowHeight) ? Math.max(height + clearance, Math.min(400, rowHeight!)) : defaultStepY;
  const count = boundedInteger(columns, 128, 1, 128);
  const canvasWidth = options.canvasWidth ?? Math.min(6, count) * stepX - gap;
  const fit = Math.max(1, Math.floor((canvasWidth + gap) / stepX));
  const fittedColumns = Math.min(count, fit);
  const fittedRows = boundedInteger(rows, 8, 1, 1000);
  const packedHeight = (fittedRows - 1) * stepY + height;
  const canvasHeight = boundedInteger(options.minCanvasHeight, packedHeight, packedHeight, packedHeight + stepY - 1);
  return {
    mode: options.placementMode,
    columns: fittedColumns,
    rows: fittedRows,
    stepX,
    stepY,
    iconWidth: Math.min(width, canvasWidth),
    iconHeight: height,
    canvasWidth: count < fit ? count * stepX - gap : canvasWidth,
    canvasHeight,
  };
}

export type DesktopGridGeometry = ReturnType<typeof desktopGridGeometry>;

export function desktopIconRect(entry: GridPlacement, geometry: DesktopGridGeometry) {
  return {
    x: Math.round(entry.column * geometry.stepX),
    y: Math.round(entry.row * geometry.stepY),
    width: (Math.max(1, entry.width ?? 1) - 1) * geometry.stepX + geometry.iconWidth,
    height: (Math.max(1, entry.height ?? 1) - 1) * geometry.stepY + geometry.iconHeight,
  };
}

export type DesktopIconRect = ReturnType<typeof desktopIconRect>;
export function desktopPlacementStep(geometry: DesktopGridGeometry): DesktopPoint {
  return geometry.mode === 'free' ? { x: freeStep, y: freeStep } : { x: geometry.stepX, y: geometry.stepY };
}
export function desktopIconOverlaps(a: DesktopIconRect, b: DesktopIconRect) {
  return a.x < b.x + b.width + clearance && a.x + a.width + clearance > b.x
    && a.y < b.y + b.height + clearance && a.y + a.height + clearance > b.y;
}

function nearestPlacement(entry: GridPlacement, placed: readonly GridPlacement[], geometry: DesktopGridGeometry) {
  const { width, height, x, y } = desktopIconRect(entry, geometry);
  const occupied = placed.map((item) => desktopIconRect(item, geometry));
  const limits = { minX: 0, minY: 0, maxX: Math.max(0, geometry.canvasWidth - width), maxY: Math.max(0, geometry.canvasHeight - height) };
  const point = nearestDesktopPoint({ x: Number.isFinite(x) ? x : 0, y: Number.isFinite(y) ? y : 0 }, limits,
    desktopPlacementStep(geometry), (px, py) => !occupied.some((item) => desktopIconOverlaps({ x: px, y: py, width, height }, item)));
  return point && { ...entry, column: point.x / geometry.stepX, row: point.y / geometry.stepY };
}

export function normalizeDesktopIcons(
  ids: readonly string[],
  source: readonly GridPlacement[],
  geometry: DesktopGridGeometry,
  sizes?: ReadonlyMap<string, { width?: number; height?: number }>,
  reserved: readonly GridPlacement[] = [],
) {
  const byId = new Map(source.map((entry) => [entry.id, entry]));
  const placed: GridPlacement[] = [...reserved];
  [...new Set(ids)].forEach((id, index) => {
    const saved = byId.get(id);
    const declared = sizes?.get(id);
    const entry = {
      id,
      column: saved?.column ?? Math.floor(index / geometry.rows),
      row: saved?.row ?? index % geometry.rows,
      width: boundedInteger(declared?.width ?? saved?.width, 1, 1, geometry.columns),
      height: boundedInteger(declared?.height ?? saved?.height, 1, 1, geometry.rows),
      zIndex: boundedInteger(saved?.zIndex, 0, 0, 10000),
    };
    const position = nearestPlacement(entry, placed, geometry);
    if (position) placed.push(position);
  });
  return placed.slice(reserved.length);
}

/** 占满一行的小组件向两侧扩到相邻项目或屏幕边缘，其他项目不动。 */
export function fillDesktopRows(
  entries: GridPlacement[],
  ids: ReadonlySet<string>,
  geometry: DesktopGridGeometry,
): GridPlacement[] {
  const result = [...entries];
  result.forEach((entry, index) => {
    if (!ids.has(entry.id)) return;
    const occupied = result.filter((other) => other !== entry).map((other) => desktopIconRect(other, geometry));
    const fits = (next: GridPlacement) => !overlapsAny(desktopIconRect(next, geometry), occupied);
    let current = entry;
    for (;;) {
      const next = { ...current, column: current.column - 1, width: (current.width ?? 1) + 1 };
      if (next.column < 0 || !fits(next)) break;
      current = next;
    }
    for (;;) {
      const next = { ...current, width: (current.width ?? 1) + 1 };
      if (next.column + next.width > geometry.columns || !fits(next)) break;
      current = next;
    }
    result[index] = current;
  });
  return result;
}

export function moveDesktopIcon(
  layout: readonly GridPlacement[],
  id: string,
  column: number,
  row: number,
  geometry: DesktopGridGeometry,
) {
  const current = layout.find((item) => item.id === id);
  if (!current) return null;
  const next = nearestPlacement(
    { ...current, column, row },
    layout.filter((item) => item.id !== id),
    geometry,
  );
  return next && layout.map((item) => (item.id === id ? next : item));
}
