import { useEffect, useState } from 'react';
import { CountdownProgress, ExpiringValue } from '@xyzos/desk-ui';

export function ExpiryDemo({ value = false }: { value?: boolean }) {
  const [remaining, setRemaining] = useState(23000);
  useEffect(() => {
    const timer = setInterval(() => setRemaining((current) => (current <= 1000 ? 30000 : current - 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div style={{ maxWidth: 360, width: '100%' }}>
      {value ? (
        <ExpiringValue
          label="演示值"
          value="246810"
          displayValue="246 810"
          remainingMs={remaining}
          durationMs={30000}
          revealable
          onCopy={() => Promise.resolve()}
        />
      ) : (
        <CountdownProgress
          label="下次刷新"
          remaining={remaining}
          duration={30000}
          valueText={`00:${String(remaining / 1000).padStart(2, '0')}`}
        />
      )}
    </div>
  );
}
