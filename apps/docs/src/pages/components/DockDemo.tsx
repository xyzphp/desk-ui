import { useState } from 'react';
import { AppIcon, Dock, DockItem, DockSeparator, appGradients } from '@xyzos/desk-ui';

export function DockDemo({
  autoHide = false,
  variant = 'desktop',
}: {
  autoHide?: boolean;
  variant?: 'desktop' | 'tablet';
}) {
  const [running, setRunning] = useState(new Set(['guide']));
  const toggle = (id: string) =>
    setRunning((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const apps = [
    { id: 'guide', label: '使用指南', icon: 'book-open' as const, color: appGradients.blue },
    { id: 'forms', label: '表单', icon: 'text-cursor-input' as const, color: appGradients.green },
    { id: 'layout', label: '布局', icon: 'layout-grid' as const, color: appGradients.pink },
  ];
  return (
    <Dock variant={variant} autoHide={autoHide}>
      {apps.slice(0, 2).map((a) => (
        <DockItem key={a.id} label={a.label} running={running.has(a.id)} onActivate={() => toggle(a.id)}>
          <AppIcon icon={a.icon} color={a.color} />
        </DockItem>
      ))}
      <DockSeparator />
      {apps.slice(2).map((a) => (
        <DockItem
          key={a.id}
          label={a.label}
          badge={3}
          attentionLabel={`${a.label}，3 项更新`}
          running={running.has(a.id)}
          onActivate={() => toggle(a.id)}
        >
          <AppIcon icon={a.icon} color={a.color} />
        </DockItem>
      ))}
    </Dock>
  );
}
