import { useRef, useState } from 'react';
import { ConfirmDialog, DesktopPageMenu, useMessages, type DesktopPagerHandle } from '@xyzos/desk-ui';
import { docsMessages } from './locale';

export function usePageMenu() {
  const labels = useMessages(docsMessages).docs.menu;
  const pager = useRef<DesktopPagerHandle>(null);
  const [context, setContext] = useState<{ x: number; y: number; appId?: string; current?: DesktopPagerHandle } | null>(null);
  const [pending, setPending] = useState<DesktopPagerHandle>();
  function open(x: number, y: number, appId?: string) {
    setContext({ x, y, appId, current: pager.current ?? undefined });
  }
  const entries = context?.current && (
    <DesktopPageMenu
      pager={context.current}
      appId={context.appId}
      labels={labels}
      onRemovePage={() => setPending(context.current)}
    />
  );
  const dialog = pending && (
    <ConfirmDialog
      open
      danger
      title={labels.deletePage}
      message={labels.deletePageHint}
      confirmLabel={labels.deletePage}
      cancelLabel={labels.cancelPage}
      onCancel={() => setPending(undefined)}
      onConfirm={() => {
        const latest = pager.current;
        if (latest?.empty && latest.page === pending.page && latest.count === pending.count) latest.removeEmpty();
        setPending(undefined);
      }}
    />
  );
  return { pager, context, setContext, open, entries, dialog };
}
