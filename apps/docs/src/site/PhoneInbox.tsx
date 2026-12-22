import { useEffect, useRef, useState } from 'react';
import { DesktopCard, IconButton, NotificationCenter, PopoverTitle, Switch, useMessages } from '@xyzos/desk-ui';
import { docsMessages } from './locale';

export function PhoneInbox({ open, onClose }: { open: boolean; onClose: () => void }) {
  const menu = useMessages(docsMessages).docs.menu;
  const panel = useRef<HTMLElement>(null);
  const [settings, setSettings] = useState(false);
  const [alerts, setAlerts] = useState(true);
  const [updates, setUpdates] = useState(true);
  const [unread, setUnread] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    if (open) panel.current?.focus({ preventScroll: true });
  }, [open]);
  if (!open) return null;
  const title = settings ? menu.notificationOptions : menu.notifications;
  const close = () => { setSettings(false); onClose(); };
  return (
    <div data-phone-backdrop="" onClick={event => {
      if (event.target === event.currentTarget) close();
    }} onKeyDown={event => { if (event.key === 'Escape') close(); }}>
      <aside ref={panel} tabIndex={-1} data-phone-notices="" role="dialog" aria-label={title}>
        <DesktopCard title={title} headerless tilt={false} collapsible={false} data-glass-regular="" data-glass-adaptive="">
          <div className="ds-inbox-header" data-glass-region="">
            <PopoverTitle>{title}</PopoverTitle>
            <IconButton variant="quiet" icon={settings ? 'arrow-left' : 'settings'}
              label={settings ? menu.notifications : menu.notificationOptions} onClick={() => setSettings(!settings)} />
            <IconButton variant="quiet" icon="x" label={menu.dismissInbox} onClick={close} />
          </div>
          <div className="ds-inbox-body">
            {settings ? (
              <fieldset className="ds-inbox-options">
                <Switch checked={alerts} onCheckedChange={setAlerts}>{menu.desktopAlert}</Switch>
                <PopoverTitle>{menu.receiveAlerts}</PopoverTitle>
                <Switch checked={updates} onCheckedChange={setUpdates}>{menu.updatesAlert}</Switch>
              </fieldset>
            ) : (
              <NotificationCenter label={title} items={dismissed ? [] : [
                { id: 'docs', title: menu.updatesAlert, message: menu.notificationsDemo, unread },
              ]} onMarkRead={() => setUnread(false)} onMarkAllRead={() => setUnread(false)}
                onActivate={() => setUnread(false)} onDismiss={() => setDismissed(true)} onClear={() => setDismissed(true)} />
            )}
          </div>
        </DesktopCard>
      </aside>
    </div>
  );
}
