import { WidgetResizeGrip } from './WidgetResizeGrip';
import { useId, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import type { GridPlacement } from './gridPlacement';
import { cx } from '../foundation/cx';
import { useLabels } from '../foundation/ConfigProvider';
import { useControllable } from '../foundation/useControllable';
import { AppIcon, type AppIconAppearance } from './AppIcon';
import { SelectionArea } from './SelectionArea';
import { useGridLayout, type GridLayoutOptions, type GridLayoutLabels } from './useGridLayout';
import { desktopIconPixels, type DesktopIconPlacementMode } from './desktopIconPlacement';
import { useDesktopIconWidth } from './useDesktopIconWidth';

const widgetInteractiveSelector =
  'button, input, select, textarea, a, audio, video, iframe, [contenteditable], [data-widget-interactive]';

export interface DesktopIconGridItem {
  id: string;
  label: string;
  /** Default is 'icon'; 'widget' renders a multi-cell interactive widget surface on the same grid. */
  kind?: 'icon' | 'widget';
  /** Column span on the desktop grid (defaults to 1). */
  width?: number;
  /** Row span on the desktop grid (defaults to 1). */
  height?: number;
  /** Widget content or custom artwork inside the desktop icon. */
  content?: ReactNode;
  /** 只有一条的小组件（如搜索框）：内容垂直居中，手柄、选中框和落点都贴着这一条，而不是整格。 */
  shape?: 'bar';
  /** 占满所在行的空余列，随屏幕宽度变化；width 作为最小列数。 */
  fill?: boolean;
  resize?: {
    label: string;
    sizes: readonly { cols: number; rows: number }[];
    /** 除 sizes 外，还可以拖到屏幕右侧边缘以内的任意整列宽度。 */
    anyWidth?: boolean;
    onChange: (cols: number, rows: number) => void;
  };
  app?: AppIconAppearance;
  unreadCount?: number;
  attention?: boolean;
  unreadLabel?: (count: number) => string;
  disabled?: boolean;
}
export interface DesktopIconGridProps
  extends Omit<ComponentProps<'section'>, 'children' | 'onSelect'>, GridLayoutOptions {
  label: string;
  items: readonly DesktopIconGridItem[];
  /** 网格对齐或沿用原桌面的 8px 微步摆放。 */
  placementMode?: DesktopIconPlacementMode;
  /** 自动紧凑排列，拖动图标或选中组调整顺序。 */
  autoArrange?: boolean;
  /** 补足最后一行下方的可用空间，不额外增加整行。 */
  minCanvasHeight?: number;
  selectedIds?: readonly string[];
  defaultSelectedIds?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  onOpen?: (item: DesktopIconGridItem) => void;
  onItemContextMenu?: (item: DesktopIconGridItem, point: { x: number; y: number }) => void;
  labels?: Partial<GridLayoutLabels>;
  grouping?: NonNullable<Parameters<typeof useGridLayout>[6]> & {
    createLabel?: string;
    create: (ids: string[], entries: GridPlacement[]) => string;
  };
}
/** 网格位置和多选只返回受控数据，宿主负责账号隔离、保存与打开授权。 */
export function DesktopIconGrid({
  label,
  items,
  placementMode = 'grid',
  autoArrange = false,
  minCanvasHeight,
  selectedIds,
  defaultSelectedIds = [],
  onSelectionChange,
  onOpen,
  onItemContextMenu,
  layout,
  defaultLayout,
  onLayoutChange,
  columns,
  rows,
  rowHeight,
  disabled,
  labels: overrides,
  grouping,
  className,
  ...rest
}: DesktopIconGridProps) {
  const labels = useLabels('gridLayout', overrides);
  const [selected, setSelected] = useControllable<readonly string[]>(selectedIds, defaultSelectedIds, (next) =>
    onSelectionChange?.([...next]),
  );
  const root = useRef<HTMLDivElement>(null);
  const canvasWidth = useDesktopIconWidth(root);
  // 小组件只占用格子，显隐时沿用应用图标的格距。
  const iconSize = items.reduce((size, item) => {
    if (item.kind === 'widget' && !item.app) return size;
    return Math.max(size, desktopIconPixels(item.app?.size));
  }, 0) || 56;
  const blockedDoubleClick = useRef<string | null>(null);
  const instructions = useId();
  const byId = new Map(items.map((item) => [item.id, item]));
  const [menu, setMenu] = useState<{ x: number; y: number; id: string }>();
  const grid = useGridLayout(
    items,
    { layout, defaultLayout, onLayoutChange, columns, rows, rowHeight, disabled },
    root,
    false,
    labels,
    { placementMode, autoArrange, iconSize, canvasWidth, minCanvasHeight },
    grouping,
  );
  function groupSelection(id: string) {
    if (!grouping?.createLabel || disabled || selected.length < 2 || !selected.includes(id)) return;
    const selection = new Set(selected);
    const apps = grid.entries.filter((entry) => {
      const item = byId.get(entry.id);
      return selection.has(entry.id) && item && !item.disabled && item.kind !== 'widget' && !grouping.isGroup(entry.id);
    });
    if (apps.length < 2 || apps.length > 256 || !apps.some((entry) => entry.id === id)) return;
    return apps.sort((a, b) => a.column - b.column || a.row - b.row).map((entry) => entry.id);
  }
  const selectedApps = menu && groupSelection(menu.id);
  function iconMenu(item: DesktopIconGridItem, point: { x: number; y: number }) {
    if (groupSelection(item.id)) {
      setMenu({ ...point, id: item.id });
    } else onItemContextMenu?.(item, point);
  }
  const select = (item: DesktopIconGridItem, additive: boolean) => {
    if (disabled || item.disabled) return;
    const retained = selected.filter((id) => !items.some((candidate) => candidate.id === id && !candidate.disabled));
    setSelected(
      additive
        ? selected.includes(item.id)
          ? selected.filter((id) => id !== item.id)
          : [...selected, item.id]
        : [...new Set([...retained, item.id])],
    );
  };
  return (
    <section {...rest} aria-label={label} className={cx('ds-desktop-grid', className)}>
      <p id={instructions} className="ds-visually-hidden">
        {labels.instructions}
      </p>
      <SelectionArea
        label={label}
        value={selected}
        onValueChange={setSelected}
        disabled={disabled}
        disabledIds={items.filter((item) => item.disabled).map((item) => item.id)}
      >
        {(previewIds) => (
          <div ref={root} className="ds-grid-canvas" style={{ height: grid.height }}>
            {grid.preview && !grid.groupTarget && (
              <div
                className="ds-grid-ghost"
                style={grid.styleOf(grid.preview)}
                data-widget-shape={byId.get(grid.preview.id)?.shape}
                aria-hidden="true"
              />
            )}
            {grid.entries.map((entry) => {
              const item = byId.get(entry.id)!;
              const unavailable = disabled || item.disabled;
              const offset = grid.drag?.ids.has(item.id) ? grid.drag.offset : null;
              const source = grid.groupTarget === item.id && grid.groupSources?.size === 1
                ? byId.get([...grid.groupSources][0]!) : undefined;
              const style = grid.styleOf(entry);
              const isWidget = item.kind === 'widget';
              if (isWidget) {
                return (
                  <div
                    key={item.id}
                    className={cx(
                      'ds-grid-slot',
                      'ds-grid-desktop-widget-slot',
                      grid.groupTarget === item.id && 'is-group-target',
                      previewIds.includes(item.id) && 'is-selected',
                    )}
                    style={
                      offset
                        ? { ...style, transform: `translate(${offset.x}px, ${offset.y}px)`, zIndex: 10002 }
                        : style
                    }
                    data-selection-id={item.id}
                    data-grid-group={grouping?.isGroup(item.id) ? item.id : undefined}
                    data-selection-disabled={unavailable || undefined}
                    data-dragging={offset ? true : undefined}
                    data-widget-grid-item="true"
                    data-widget-shape={item.shape}
                    tabIndex={unavailable ? -1 : 0}
                    aria-label={item.label}
                    aria-describedby={unavailable ? undefined : instructions}
                    aria-keyshortcuts={
                      unavailable
                        ? undefined
                        : `Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown${onItemContextMenu ? ' Shift+F10' : ''}`
                    }
                    onPointerDownCapture={(event) => {
                      // Controls skip grid.pointerDown; their next press must end the previous drag's click suppression.
                      if (event.button === 0 && event.isPrimary !== false) grid.clearDragClick();
                    }}
                    onPointerDown={(event) => {
                      if (unavailable || event.button !== 0) return;
                      const target = event.target as Element | null;
                      if (target?.closest(widgetInteractiveSelector)) return;
                      grid.pointerDown(event, item.id, item.label, selected);
                    }}
                    onClickCapture={(event) => {
                      if (event.detail > 0 && grid.wasDragged(item.id)) {
                        event.preventDefault();
                        event.stopPropagation();
                      }
                    }}
                    onClick={(event) => {
                      if (unavailable || event.defaultPrevented) return;
                      const target = event.target as Element | null;
                      if (target?.closest(widgetInteractiveSelector)) return;
                      select(item, event.ctrlKey || event.metaKey || event.shiftKey);
                    }}
                    onContextMenu={(event) => {
                      if (unavailable || !onItemContextMenu || event.defaultPrevented) return;
                      event.preventDefault();
                      event.stopPropagation();
                      onItemContextMenu(item, { x: event.clientX, y: event.clientY });
                    }}
                    onKeyDown={(event) => {
                      if (unavailable) return;
                      if (
                        onItemContextMenu &&
                        !event.nativeEvent.isComposing &&
                        !event.defaultPrevented &&
                        (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))
                      ) {
                        event.preventDefault();
                        event.stopPropagation();
                        if (!event.repeat) {
                          const rect = event.currentTarget.getBoundingClientRect();
                          onItemContextMenu(item, { x: rect.right, y: rect.top });
                        }
                        return;
                      }
                      grid.keyDown(event, item.id, item.label);
                      if (event.target === event.currentTarget && event.key === ' ' && !event.repeat) {
                        event.preventDefault();
                        select(item, event.ctrlKey || event.metaKey || event.shiftKey);
                      }
                    }}
                  >
                    {item.content}
                    {!unavailable && (
                      <WidgetResizeGrip item={item} group={grouping?.isGroup(item.id)} cols={entry.width} maxCols={Math.floor(grid.columns - entry.column)} />
                    )}
                    {!unavailable && <span className="ds-desktop-grip" data-widget-drag-handle="true" aria-hidden="true" />}
                  </div>
                );
              }
              return (
                <div
                  key={item.id}
                  className={cx('ds-grid-slot ds-grid-icon-slot', grid.groupTarget === item.id && 'is-group-target',
                    grid.groupTarget && grid.groupSources?.has(item.id) && 'is-group-source')}
                  style={
                    offset ? { ...style, transform: `translate(${offset.x}px, ${offset.y}px)`, zIndex: 10002 } : style
                  }
                  data-selection-id={item.id}
                  data-grid-group={grouping?.isGroup(item.id) ? item.id : undefined}
                  data-selection-disabled={unavailable || undefined}
                  // 指针释放可能生成 click / dblclick；拖动不应选中或打开图标。
                  onClickCapture={(event) => {
                    if (event.detail === 1) blockedDoubleClick.current = null;
                    if (event.detail > 0 && grid.wasDragged(item.id)) {
                      blockedDoubleClick.current = item.id;
                      event.preventDefault();
                      event.stopPropagation();
                    }
                  }}
                  onDoubleClickCapture={(event) => {
                    if (blockedDoubleClick.current === item.id || grid.wasDragged(item.id)) {
                      event.preventDefault();
                      event.stopPropagation();
                    }
                  }}
                  onContextMenu={(event) => {
                    if (unavailable || (!onItemContextMenu && !groupSelection(item.id)) || event.defaultPrevented) return;
                    event.preventDefault();
                    event.stopPropagation();
                    event.currentTarget.querySelector<HTMLElement>('.ds-grid-icon')?.focus({ preventScroll: true });
                    iconMenu(item, { x: event.clientX, y: event.clientY });
                  }}
                >
                  <AppIcon
                    {...item.app}
                    variant="desktop"
                    label={item.label}
                    size={desktopIconPixels(item.app?.size)}
                    className="ds-grid-icon"
                    unreadCount={item.unreadCount}
                    attention={item.attention}
                    unreadLabel={item.unreadLabel}
                    data-dragging={offset ? true : undefined}
                    selected={previewIds.includes(item.id)}
                    aria-disabled={unavailable || undefined}
                    aria-describedby={unavailable ? undefined : instructions}
                    aria-keyshortcuts={
                      unavailable ? undefined : `Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown${onItemContextMenu ? ' Shift+F10' : ''}`
                    }
                    tabIndex={unavailable ? -1 : 0}
                    onPointerDown={(event) => grid.pointerDown(event, item.id, item.label, selected)}
                    onClick={(event) => {
                      event.preventDefault();
                      select(item, event.ctrlKey || event.metaKey || event.shiftKey);
                    }}
                    onOpen={() => {
                      if (!unavailable) onOpen?.(item);
                    }}
                    onKeyDown={(event) => {
                      if (unavailable) return;
                      if (onItemContextMenu && !event.nativeEvent.isComposing && !event.defaultPrevented
                        && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
                        event.preventDefault();
                        event.stopPropagation();
                        if (!event.repeat) {
                          const rect = event.currentTarget.getBoundingClientRect();
                          iconMenu(item, { x: rect.right, y: rect.top });
                        }
                        return;
                      }
                      grid.keyDown(event, item.id, item.label);
                      if (event.key === ' ' && !event.repeat) {
                        event.preventDefault();
                        select(item, event.ctrlKey || event.metaKey || event.shiftKey);
                      }
                    }}
                  >
                    {source && !item.content ? (
                      <div className="ds-pager-folder ds-widget-frame">
                        {[item, source].map((icon) => (
                          <AppIcon key={icon.id} {...icon.app} cornerMark={undefined} size={undefined} iconSize={undefined} />
                        ))}
                      </div>
                    ) : item.content}
                  </AppIcon>
                  {!unavailable && item.resize && (
                    <WidgetResizeGrip item={item} group={grouping?.isGroup(item.id)} />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </SelectionArea>
      {menu && grouping?.createLabel && selectedApps && (
        <ContextMenu x={menu.x} y={menu.y} aria-label={grouping.createLabel} onClose={() => setMenu(undefined)}>
          <ContextMenuItem icon="folder" onClick={() => {
            setMenu(undefined);
            setSelected([grouping.create(selectedApps, grid.entries)]);
          }}>
            {grouping.createLabel}
          </ContextMenuItem>
        </ContextMenu>
      )}
      <span className="ds-visually-hidden" role="status">
        {grid.message}
      </span>
      {grid.overflow > 0 && (
        <p className="ds-grid-overflow" role="status">
          {labels.overflow(grid.overflow)}
        </p>
      )}
    </section>
  );
}
