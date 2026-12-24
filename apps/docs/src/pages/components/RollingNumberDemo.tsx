import { useState } from 'react';
import { Button, Inline, RollingNumber, Stack } from '@xyzos/desk-ui';

export function RollingNumberDemo() {
  const [value, setValue] = useState(9);
  return (
    <Stack gap="lg">
      <Inline gap="lg">
        <strong style={{ fontSize: 28 }}>
          <RollingNumber value={value} />
        </strong>
        <span>
          <RollingNumber value={`${Math.min(value, 12)}/${value}`} /> 项
        </span>
      </Inline>
      <Inline gap="sm">
        <Button icon="minus" onClick={() => setValue((current) => Math.max(0, current - 1))}>
          减 1
        </Button>
        <Button icon="plus" onClick={() => setValue((current) => current + 1)}>
          加 1
        </Button>
        <Button onClick={() => setValue((current) => (current < 100 ? current + 95 : current - 95))}>相差 95</Button>
      </Inline>
    </Stack>
  );
}
