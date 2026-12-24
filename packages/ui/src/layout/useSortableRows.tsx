import { useRef, type DragEvent, type PointerEvent, type ReactNode } from 'react';
import { useLabels } from '../foundation/ConfigProvider';
import { cx } from '../foundation/cx';
import type { SortableListItem, SortableListLabels } from './SortableList';
import { useSortableList } from './useSortableList';

export interface SortableRowsOptions {
  /** 按显示顺序给出每一行，label 用于播报。 */
  items: readonly Pick<SortableListItem, 'id' | 'label' | 'disabled'>[];
  /** 把第 from 行移到第 to 行的位置；宿主更新 items 后显示新顺序。 */
  onMove: (from: number, to: number) => void;
  disabled?: boolean;
  labels?: Partial<SortableListLabels>;
}

const INTERACTIVE = 'input, select, textarea, button, a, summary, label';

/**
 * 表格等不能使用 SortableList 的结构：整行按住移动即可拖动，Alt 加方向键直接移动。
 * listProps 放在各行的直接父元素（例如 tbody），announcer 放在表格外面。
 */
export function useSortableRows<L extends HTMLElement = HTMLTableSectionElement>({
  items,
  onMove,
  disabled,
  labels: overrides,
}: SortableRowsOptions) {
  const labels = useLabels('sortableList', overrides);
  const { root, ...state } = useSortableList<L>({ items, onMove, disabled, dragMode: 'row' }, labels);
  // dragstart 的目标总是整行，只能在按下时判断是不是从行内控件开始的。
  const fromControl = useRef(false);
  const rowProps = (id: string) => {
    const index = state.order.indexOf(id);
    const fixed = state.blocked || !!items[index]?.disabled;
    const active = state.active?.id === id ? state.active : null;
    return {
      'data-sort-id': id,
      'data-sort-handle': id,
      'aria-describedby': `${state.id}-help`,
      'aria-keyshortcuts': 'Alt+ArrowUp Alt+ArrowDown',
      className: cx(
        'ds-sort-item ds-sort-tablerow',
        active && 'is-dragging',
        active && active.kind !== 'keyboard' && 'is-drag-source',
      ),
      style: state.itemStyle(index),
      draggable: !fixed,
      tabIndex: fixed ? -1 : 0,
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        fromControl.current = event.target instanceof Element && !!event.target.closest(INTERACTIVE);
      },
      onDragStart: (event: DragEvent<HTMLElement>) => {
        if (fromControl.current) event.preventDefault();
        else state.dragStart(event, id);
      },
    };
  };
  const listProps = {
    ref: root,
    'data-sort-list': state.id,
    'data-sorting': state.active ? '' : undefined,
    onKeyDown: state.key,
    onBlur: (event: { currentTarget: L; relatedTarget: EventTarget | null }) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) state.leave();
    },
    onDragEnter: state.dragOver,
    onDragOver: state.dragOver,
    onDrop: state.nativeDrop,
    onDragEnd: () => void state.finish(),
  };
  const announcer: ReactNode = (
    <>
      <span className="ds-visually-hidden" id={`${state.id}-help`}>
        {labels.rowMovementInstructions}
      </span>
      <span className="ds-visually-hidden" role="status">
        {state.message}
      </span>
    </>
  );
  return { listProps, rowProps, announcer };
}
