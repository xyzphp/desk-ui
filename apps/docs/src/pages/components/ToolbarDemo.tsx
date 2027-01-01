import { useState } from 'react';
import { Button, Panel, Toolbar, ToolbarActions, useLocale } from '@xyzos/desk-ui';

export function ToolbarDemo() {
  const english = useLocale() === 'en-US';
  const [count, setCount] = useState(0);
  return (
    <Panel flush>
      <Toolbar title={`${english ? 'Drafts' : '草稿'} (${count})`}>
        <ToolbarActions>
          <Button icon="undo-2" disabled={!count} onClick={() => setCount((value) => value - 1)}>
            {english ? 'Undo' : '撤销'}
          </Button>
          <Button variant="primary" icon="plus" onClick={() => setCount((value) => value + 1)}>
            {english ? 'New draft' : '新建草稿'}
          </Button>
        </ToolbarActions>
      </Toolbar>
    </Panel>
  );
}
