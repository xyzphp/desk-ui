import { useState, type CSSProperties } from 'react';
import { Button, Stack, Text, useDesktop, useSortableBoard, type SortableBoardMove } from '@xyzos/desk-ui';

interface Column {
  id: string;
  title: string;
  locked?: boolean;
  items: { id: string; title: string }[];
}

const initial: Column[] = [
  {
    id: 'inbox',
    title: '收集箱',
    locked: true,
    items: [
      { id: 'i1', title: '整理需求清单' },
      { id: 'i2', title: '确认交付时间' },
    ],
  },
  {
    id: 'doing',
    title: '进行中',
    items: [
      { id: 'd1', title: '绘制界面草图' },
      { id: 'd2', title: '编写接口说明' },
      { id: 'd3', title: '准备示例数据' },
    ],
  },
  { id: 'done', title: '已完成', items: [{ id: 'f1', title: '建立项目目录' }] },
];

function apply(columns: Column[], move: SortableBoardMove) {
  if (move.type === 'column') {
    const moving = columns.find((column) => column.id === move.id)!;
    const rest = columns.filter((column) => column.id !== move.id);
    const index = move.before ? rest.findIndex((column) => column.id === move.before) : rest.length;
    return [...rest.slice(0, index), moving, ...rest.slice(index)];
  }
  const card = columns.flatMap((column) => column.items).find((item) => item.id === move.id)!;
  const next = columns.map((column) => ({ ...column, items: column.items.filter((item) => item.id !== move.id) }));
  const target = next.find((column) => column.id === move.to)!;
  const index = move.before ? target.items.findIndex((item) => item.id === move.before) : target.items.length;
  target.items.splice(index, 0, card);
  return next;
}

const boardStyle: CSSProperties = { display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 };
const columnStyle: CSSProperties = {
  display: 'flex',
  flex: '0 0 200px',
  flexDirection: 'column',
  gap: 8,
  padding: 8,
  borderRadius: 'var(--ds-radius-lg)',
  background: 'var(--bg-win)',
};
const headStyle: CSSProperties = { display: 'flex', justifyContent: 'space-between', padding: '2px 4px', cursor: 'grab' };
const itemsStyle: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8, minHeight: 40 };
const cardStyle: CSSProperties = {
  padding: '8px 10px',
  border: '1px solid var(--border)',
  borderRadius: 'var(--ds-radius-md)',
  background: 'var(--bg-panel)',
  fontSize: 13,
  cursor: 'grab',
};

export function SortableBoardDemo() {
  const { phone } = useDesktop();
  const [columns, setColumns] = useState(initial);
  const { ref, message, instructions } = useSortableBoard({
    version: columns.map((column) => `${column.id}:${column.items.map((item) => item.id).join(',')}`).join('|'),
    onMove: (move) => setColumns((current) => apply(current, move)),
  });
  return (
    <Stack gap="md">
      <div ref={ref} data-phone-board={phone || undefined} style={boardStyle} aria-label="示例看板" aria-describedby="sortable-board-help">
        {columns.map((column) => (
          <section
            key={column.id}
            style={phone ? { ...columnStyle, flex: undefined } : columnStyle}
            data-board-column={column.id}
            data-board-label={column.title}
            data-board-locked={column.locked || undefined}
          >
            <header style={headStyle} data-board-column-handle>
              <Text strong size="sm">
                {column.title}
              </Text>
              <Text tone="muted" size="sm">
                {column.locked ? '固定' : column.items.length}
              </Text>
            </header>
            <div style={itemsStyle} data-board-items>
              {column.items.map((item) => (
                <article key={item.id} style={cardStyle} tabIndex={0} data-board-item={item.id}>
                  {item.title}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
      <span id="sortable-board-help" className="ds-visually-hidden">
        {instructions}
      </span>
      <span className="ds-visually-hidden" role="status">
        {message}
      </span>
      <Button onClick={() => setColumns(initial)}>恢复示例</Button>
    </Stack>
  );
}
