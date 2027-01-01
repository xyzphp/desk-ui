import { useState } from 'react';
import {
  AppIcon,
  Dock,
  DockItem,
  StartMenu,
  appGradients,
  type StartMenuAction,
  type StartMenuItem,
} from '@xyzos/desk-ui';
import { MenuBarDemo } from './MenuBarDemo';

const apps = [
  { id: 'guide', label: '使用指南', icon: 'book-open', color: appGradients.blue },
  { id: 'forms', label: '表单', icon: 'text-cursor-input', color: appGradients.green },
  { id: 'layout', label: '布局', icon: 'layout-grid', color: appGradients.pink },
  { id: 'files', label: '文件管理', icon: 'folder', color: appGradients.orange },
  { id: 'chat', label: '聊天', icon: 'messages-square', color: appGradients.teal },
  { id: 'settings', label: '系统设置', icon: 'settings', color: appGradients.slate },
] as const;

const items: StartMenuItem[] = apps.map((app) => ({
  id: app.id,
  label: app.label,
  icon: <AppIcon icon={app.icon} color={app.color} />,
}));

export function StartMenuDemo({ align }: { align: 'center' | 'left' }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const actions: StartMenuAction[] = [
    { id: 'settings', label: '系统设置', icon: 'settings', onSelect: () => setMessage('点击了系统设置') },
    { id: 'lock', label: '锁定屏幕', icon: 'key-round', onSelect: () => setMessage('点击了锁定屏幕') },
    { id: 'logout', label: '退出登录', icon: 'log-out', onSelect: () => setMessage('点击了退出登录') },
  ];
  return (
    <MenuBarDemo windows align={align} message={message}>
      <Dock>
        <StartMenu
          open={open}
          onOpenChange={setOpen}
          align={align}
          items={items}
          onSelect={(id) => setMessage(`打开 ${apps.find((app) => app.id === id)?.label}`)}
          userName="小宇宙"
          actions={actions}
        />
        {apps.slice(0, 3).map((app) => (
          <DockItem key={app.id} label={app.label} running={app.id === 'guide'}
            onActivate={() => setMessage(`打开 ${app.label}`)}>
            <AppIcon icon={app.icon} color={app.color} />
          </DockItem>
        ))}
      </Dock>
    </MenuBarDemo>
  );
}
