import { useRef, useState } from 'react';
import { Button, DatePopover } from '@xyzos/desk-ui';

export function DatePopoverDemo() {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('2026-11-08');
  return (
    <>
      <Button
        ref={trigger}
        icon="calendar-days"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {value || '设置截止日期'}
      </Button>
      <DatePopover
        anchor={trigger}
        open={open}
        label="修改截止日期"
        value={value}
        min="2026-11-01"
        onValueChange={setValue}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
