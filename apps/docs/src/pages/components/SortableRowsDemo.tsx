import { useState } from 'react';
import { Input, Stack, useSortableRows } from '@xyzos/desk-ui';

const initial = [
  { id: 'title', label: '标题' },
  { id: 'owner', label: '负责人' },
  { id: 'due', label: '截止日期' },
  { id: 'status', label: '状态' },
];

export function SortableRowsDemo() {
  const [rows, setRows] = useState(initial);
  const { listProps, rowProps, announcer } = useSortableRows({
    items: rows,
    onMove: (from, to) =>
      setRows((current) => {
        const next = [...current];
        const [row] = next.splice(from, 1);
        if (row) next.splice(to, 0, row);
        return next;
      }),
  });
  return (
    <Stack gap="md">
      <table className="ds-table">
        <thead>
          <tr>
            <th scope="col">字段</th>
            <th scope="col">备注</th>
          </tr>
        </thead>
        <tbody {...listProps}>
          {rows.map((row) => (
            <tr key={row.id} aria-label={row.label} {...rowProps(row.id)}>
              <td>{row.label}</td>
              <td>
                <Input aria-label={`${row.label}的备注`} placeholder="可以正常选中文字" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {announcer}
    </Stack>
  );
}
