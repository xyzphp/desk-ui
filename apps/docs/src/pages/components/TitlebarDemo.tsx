import { useState } from 'react';
import { Button, WindowTitlebar, useLocale, type WindowPlatform } from '@xyzos/desk-ui';

export function TitlebarDemo({ platform, closeOnly, header }: {
  platform?: WindowPlatform;
  closeOnly?: boolean;
  header?: boolean;
}) {
  const english = useLocale() === 'en-US';
  const [state, setState] = useState<'normal' | 'closed' | 'minimized' | 'maximized'>('normal');
  const title = platform ? (platform === 'macos' ? 'macOS' : 'Windows')
    : header ? (english ? 'Completion' : '智能补全') : (english ? 'Import bookmarks' : '导入收藏夹');
  if (state === 'closed' || state === 'minimized') {
    return <Button onClick={() => setState('normal')}>
      {state === 'closed' ? (english ? 'Reopen' : '重新打开') : (english ? 'Restore' : '还原窗口')}
    </Button>;
  }
  const maximized = state === 'maximized';
  return <WindowTitlebar as={header ? 'header' : 'div'} platform={platform} maximized={maximized}
    title={maximized ? `${title} · ${english ? 'Maximized' : '已最大化'}` : title}
    controls={closeOnly ? ['close'] : undefined}
    onClose={() => setState('closed')} onMinimize={() => setState('minimized')}
    onToggleMaximize={() => setState(maximized ? 'normal' : 'maximized')} />;
}
