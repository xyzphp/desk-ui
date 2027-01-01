import { useEffect, useState } from 'react';
import { useMessages } from '@xyzos/desk-ui';
import { docsMessages } from './locale';

export function useClock() {
  const t = useMessages(docsMessages).docs.clock;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  return {
    date: t.date(now.getMonth() + 1, now.getDate(), t.weekdays[now.getDay()]!),
    time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
  };
}
