import { useEffect, useRef, useState } from 'react';
import { Popconfirm, Stack, Switch, Text } from '@xyzos/desk-ui';

export function PopconfirmDemo() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const [error, setError] = useState('');
  const [refreshes, setRefreshes] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const confirm = () => {
    if (busy) return;
    setBusy(true); setError('');
    timer.current = setTimeout(() => {
      setBusy(false);
      if (fail) setError('暂时无法完成，请重试。');
      else { setRefreshes((count) => count + 1); setOpen(false); }
    }, 700);
  };
  return <Stack gap="lg" align="start">
    <Switch checked={fail} onChange={(event) => setFail(event.currentTarget.checked)} disabled={busy}>模拟失败</Switch>
    <Popconfirm label="刷新预览" title="重新生成预览？"
      open={open} onOpenChange={(next) => { setOpen(next); if (next) setError(''); }}
      onConfirm={confirm} busy={busy} error={error} labels={{ confirm: '刷新' }} />
    <Text tone="muted" role="status">预览已刷新 {refreshes} 次</Text>
  </Stack>;
}
