import { useState } from 'react';
import {
  CommandPalette, Desktop, DesktopCard, SegmentedControl, Stack, Switch, Text,
  resolveDesktopCardStyle, useDesktop, type CommandItem, type DesktopCardStyle,
} from '@xyzos/desk-ui';

const commands: readonly CommandItem[] = [
  { id: 'new-note', label: '新建便签', description: '创建一条空白草稿', icon: 'sticky-note', group: '内容', shortcut: 'Ctrl N', keywords: ['note'] },
  { id: 'search', label: '搜索内容', description: '打开当前应用的搜索入口', icon: 'search', group: '内容', shortcut: '/', keywords: ['find'] },
  { id: 'appearance', label: '外观设置', description: '查看主题与强调色', icon: 'palette', group: '设置', keywords: ['theme'] },
  { id: 'restricted', label: '暂不可用的操作', icon: 'key-round', disabled: true },
];
export function CommandPaletteDemo() {
  const [loading, setLoading] = useState(false), [result, setResult] = useState('方向键选择，回车执行');
  return <Stack gap="lg">
    <Switch checked={loading} onCheckedChange={setLoading}>演示加载状态</Switch>
    <CommandPalette label="示例命令" items={commands} loading={loading}
      onExecute={(item) => setResult(`已执行宿主回调：${item.label}`)} onCancel={() => setResult('已触发取消回调')} />
    <Text tone="muted" role="status">{result}</Text>
  </Stack>;
}

export function GlassCommandPaletteDemo() {
  const { dark } = useDesktop();
  const [cardStyle, setCardStyle] = useState<DesktopCardStyle>('frosted');
  const [category, setCategory] = useState('all');
  const [result, setResult] = useState('');
  return <Stack gap="lg">
    <SegmentedControl aria-label="命令面板材质" value={resolveDesktopCardStyle(cardStyle, dark === true)}
      onChange={setCardStyle} options={[
        { value: 'frosted', label: '毛玻璃' },
        { value: 'liquid', label: '液态玻璃', disabled: !dark },
        { value: 'clear', label: '通透玻璃', disabled: !dark },
      ]} />
    <Desktop wallpaper="sonoma" cardStyle={cardStyle}
      style={{ position: 'relative', height: 440, padding: 20, display: 'grid', alignItems: 'center', boxSizing: 'border-box' }}>
      <DesktopCard title="命令面板" collapsible={false} tilt>
        <CommandPalette label="玻璃命令列表" variant="glass"
          items={category === 'all' ? commands : commands.filter((item) => item.group === category)}
          filters={<SegmentedControl aria-label="命令分类" value={category} onChange={setCategory} options={[
            { value: 'all', label: '全部' }, { value: '内容', label: '内容' }, { value: '设置', label: '设置' },
          ]} />}
          onExecute={(item) => setResult(item.label)} />
      </DesktopCard>
    </Desktop>
    {result && <Text role="status">{result}</Text>}
  </Stack>;
}
