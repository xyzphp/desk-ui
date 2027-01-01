import { useState } from 'react';
import { Button, Checkbox, DesktopCard, Divider, ExpiringValue, Field, Input, Progress, Stack, Text } from '@xyzos/desk-ui';

export function DesktopCardDemo() {
  const [completed, setCompleted] = useState(false);
  const [refreshed, setRefreshed] = useState(false);
  return <div style={{ position: 'relative', zIndex: 1, padding: 20, width: 'min(100%, 360px)' }}>
    <DesktopCard title="我的待办" icon="check-square" meta="2 项" summary={completed ? '今日计划已完成' : '尚有一项待办'}
      actions={[{ id: 'refresh', label: '刷新待办', icon: 'rotate-ccw', onClick: () => setRefreshed(true) }]}
      footer={<Text size="sm" tone="muted">{refreshed ? '刚刚更新' : '最近更新 09:30'}</Text>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <Checkbox checked readOnly>整理会议纪要</Checkbox>
        <Checkbox checked={completed} onChange={(event) => setCompleted(event.currentTarget.checked)}>确认下一步行动</Checkbox>
        <Divider spacing="sm" />
        <Progress label="今日任务完成度" value={completed ? 2 : 1} max={2} size="sm" />
      </div>
    </DesktopCard>
  </div>;
}

export function HeaderlessCardDemo() {
  return (
    <DesktopCard title="" headerless aria-label="演示临时值">
      <ExpiringValue
        label="演示值"
        value="246810"
        displayValue="246 810"
        revealable
        remainingMs={23000}
        durationMs={30000}
        onCopy={() => Promise.resolve()}
      />
    </DesktopCard>
  );
}

export function OverlayCardDemo() {
  const [name, setName] = useState('Alex');
  const [saved, setSaved] = useState('Alex');
  return (
    <div style={{ position: 'relative', zIndex: 1, padding: 20, width: 'min(100%, 420px)' }}>
      <DesktopCard title={saved} variant="overlay" tilt collapsible={false}>
        <Stack gap="md">
          <Field label="显示名称">
            <Input value={name} onChange={(event) => setName(event.currentTarget.value)} />
          </Field>
          <Button variant="primary" disabled={!name.trim() || saved === name.trim()} onClick={() => setSaved(name.trim())}>保存</Button>
        </Stack>
      </DesktopCard>
    </div>
  );
}
