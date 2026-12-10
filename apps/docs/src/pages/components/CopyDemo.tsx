import { useState } from 'react';
import {
  Button, CodeBlock, CopyButton, CopyField, Field, IconButton, List, ListItem, Panel, Sidebar, SplitLayout, Switch, useCopyFeedback,
} from '@xyzos/desk-ui';

/** 文档页充当宿主，只有点击时请求系统复制；组件库本身不调用剪贴板。 */
export async function copyText(text: string) {
  if (!navigator.clipboard?.writeText) return false;
  await navigator.clipboard.writeText(text);
  return true;
}

export function CopyButtonDemo() {
  const [fail, setFail] = useState(false);
  return <>
    <Switch checked={fail} onCheckedChange={setFail}>模拟复制失败</Switch>
    <CopyButton text="示例文字" onCopy={(text) => fail ? false : copyText(text)} />
    <CopyButton text="不可用" onCopy={copyText} disabled />
  </>;
}

export function CopyFieldDemo() {
  return <Field label="文档地址"><CopyField value="https://example.com/docs" onCopy={copyText} /></Field>;
}

export function CopyFeedbackDemo() {
  const { state, copy } = useCopyFeedback('Example value', copyText);
  const pending = state === 'pending';
  return <>
    <Button disabled={pending} onClick={() => void copy()}>Example value</Button>
    <IconButton icon={state === 'copied' ? 'check' : 'copy'} label="复制示例值" disabled={pending}
      onClick={() => void copy()} />
    <span role="status">{state === 'copied' ? '已复制' : state === 'error' ? '复制失败，请重试' : ''}</span>
  </>;
}

const code = '<section>\n  <h1>按纯文本显示</h1>\n  <script>example()</script>\n</section>';
export function CodeBlockDemo() {
  return <>
    <CodeBlock label="标记文本" language="html" code={code} onCopy={copyText} />
    <CodeBlock label="自动换行" wrap code={'长内容示例 '.repeat(35)} />
    <CodeBlock label="指定最大高度" maxHeight={120} code={'多行代码内容\n'.repeat(12)} onCopy={copyText} />
    <CodeBlock label="随内容展开" wrap maxHeight="none" code={'可复制的多行文本\n由外层页面统一滚动。'} onCopy={copyText} />
  </>;
}

export function InsetCodeBlockDemo() {
  return <CodeBlock label="操作提示" variant="inset" wrap maxHeight="none"
    header={<CopyButton text="DEMO-1234" onCopy={copyText} labels={{ copy: '复制示例编号' }} />}
    code={'请在项目目录中应用以下配置。\n\n{\n  "mode": "preview"\n}'}
    onCopy={copyText} copyLabels={{ copy: '复制提示词' }} />;
}

export function EmbeddedCodeBlockDemo() {
  const [selected, setSelected] = useState('setup');
  const examples = [
    { id: 'setup', label: '准备配置', text: '请检查当前目录中的配置文件。\n\n保留已有设置并报告检查结果。' },
    { id: 'status', label: '检查状态', text: '请读取当前连接状态并报告结果。' },
  ];
  const current = examples.find((example) => example.id === selected)!;
  return (
    <Panel flush>
      <SplitLayout
        sidebar={
          <Sidebar>
            <List aria-label="操作示例">
              {examples.map((example) => (
                <ListItem
                  key={example.id}
                  title={example.label}
                  selected={selected === example.id}
                  onSelect={() => setSelected(example.id)}
                />
              ))}
            </List>
          </Sidebar>
        }
      >
        <CodeBlock
          key={current.id}
          label={current.label}
          code={current.text}
          variant="inset"
          bordered={false}
          wrap
          maxHeight="none"
          onCopy={copyText}
        />
      </SplitLayout>
    </Panel>
  );
}
