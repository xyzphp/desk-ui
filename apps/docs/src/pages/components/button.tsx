import { useState } from 'react';
import { BackButton, Button, Checkbox, Field, IconButton, Select, type ButtonVariant } from '@xyzos/desk-ui';
import type { ComponentDoc } from '../../blocks/types';

function Toggle() {
  const [on, setOn] = useState(false);
  return <Button pressed={on} icon="check-square" onClick={() => setOn((v) => !v)}>隐藏已完成</Button>;
}

function Playground() {
  const [variant, setVariant] = useState<ButtonVariant>('default');
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [withIcon, setWithIcon] = useState(true);
  return (
    <div style={{ width: '100%' }}>
      <div className="docs-controls" style={{ margin: '-20px -20px 20px' }}>
        <Field label="variant">
          <Select value={variant} onChange={(e) => setVariant(e.target.value as ButtonVariant)}>
            <option value="default">default</option>
            <option value="primary">primary</option>
            <option value="quiet">quiet</option>
            <option value="danger">danger</option>
          </Select>
        </Field>
        <Checkbox checked={disabled} onChange={(e) => setDisabled(e.target.checked)}>disabled</Checkbox>
        <Checkbox checked={loading} onChange={(e) => setLoading(e.target.checked)}>loading</Checkbox>
        <Checkbox checked={withIcon} onChange={(e) => setWithIcon(e.target.checked)}>icon</Checkbox>
      </div>
      <Button variant={variant} disabled={disabled} loading={loading} icon={withIcon ? 'plus' : undefined}>新建项目</Button>
    </div>
  );
}

export const doc: ComponentDoc = {
  name: { 'zh-CN': '按钮', 'en-US': 'Button' },
  summary: {
    'zh-CN': '通用按钮，合并原生页面里并行的三套按钮写法。同一语义只用一个组件，变体通过属性表达。',
    'en-US': 'General button that merges the three parallel button styles in the original pages; one component per semantic with variants expressed through props.',
  },
  usage: [
    '主操作用 primary，每个操作区至多一个；次要操作用默认样式，工具栏中的弱操作用 quiet，删除等破坏性操作用 danger。',
    '文字前可通过 icon 添加装饰图标；只有图标的操作改用独立的图标按钮组件。',
    '切换类按钮（筛选、显示开关）使用 pressed，渲染为 aria-pressed，按下态为浅色强调背景。',
    '默认 type="button"，放进表单时需要提交请显式传 type="submit"。',
    '异步操作使用 loading 显示旋转图标并禁用重复点击。加载期间保留按钮文字，宿主可同步更新操作状态。',
    '默认和 danger 按钮悬停时保留主题底色，叠放在壁纸上也有稳定的文字与图标背景。quiet 使用透明底色和轻量悬停反馈。',
  ],
  demos: [
    {
      title: '变体',
      code: `<Button>默认</Button>
<Button variant="primary">保存</Button>
<Button variant="quiet">取消</Button>
<Button variant="danger">删除</Button>
<Button variant="primary" loading>保存中</Button>
<Button disabled>不可用</Button>`,
      render: () => (
        <>
          <Button>默认</Button>
          <Button variant="primary">保存</Button>
          <Button variant="quiet">取消</Button>
          <Button variant="danger">删除</Button>
          <Button variant="primary" loading>保存中</Button>
          <Button disabled>不可用</Button>
        </>
      ),
    },
    {
      title: '带图标的按钮',
      description: '图标名称沿用原生 data-lucide 的名称。',
      code: `<Button icon="plus" variant="primary">新增令牌</Button>
<Button icon="rotate-ccw">刷新</Button>`,
      render: () => (
        <>
          <Button icon="plus" variant="primary">新增令牌</Button>
          <Button icon="rotate-ccw">刷新</Button>
        </>
      ),
    },
    {
      title: '壁纸上的按钮',
      description: '切换亮暗主题，逐个悬停并用 Tab 聚焦，比较常规、强调、危险、弱操作和禁用状态。',
      code: `<Button icon="folder">打开项目</Button>
<Button icon="pencil" variant="primary">编辑资料</Button>
<Button icon="trash-2" variant="danger">删除</Button>
<Button icon="refresh-cw" variant="quiet">刷新</Button>
<Button icon="pause" disabled>暂停</Button>`,
      render: () => (
        <>
          <Button icon="folder">打开项目</Button>
          <Button icon="pencil" variant="primary">编辑资料</Button>
          <Button icon="trash-2" variant="danger">删除</Button>
          <Button icon="refresh-cw" variant="quiet">刷新</Button>
          <Button icon="pause" disabled>暂停</Button>
        </>
      ),
      layout: 'stage',
      stage: { wallpaper: 'sequoia' },
    },
    {
      title: '切换按钮',
      code: `const [on, setOn] = useState(false);
<Button pressed={on} icon="check-square" onClick={() => setOn((v) => !v)}>
  隐藏已完成
</Button>`,
      render: () => <Toggle />,
    },
    {
      title: '交互调试',
      description: '调试面板本身由 Field、Select、Checkbox 搭成。',
      code: `<Button variant={variant} disabled={disabled} loading={loading} icon="plus">新建项目</Button>`,
      render: () => <Playground />,
      layout: 'stack',
    },
  ],
  api: [
    {
      component: 'Button',
      props: [
        { name: 'variant', type: "'default' | 'primary' | 'quiet' | 'danger'", default: "'default'", description: '视觉变体。' },
        { name: 'size', type: "'md' | 'sm'", default: "'md'", description: 'md 高 32px，sm 高 28px。' },
        { name: 'icon', type: 'IconName', description: '文字前的图标。' },
        { name: 'pressed', type: 'boolean', description: '切换按钮的按下状态，渲染为 aria-pressed。' },
        { name: 'block', type: 'boolean', description: '撑满容器宽度。' },
        { name: 'loading', type: 'boolean', default: 'false', description: '加载图标替换操作图标，自动禁用并设置 aria-busy。' },
        { name: '…button 属性', type: "ComponentProps<'button'>", description: '其余原生属性透传，type 默认为 "button"。' },
      ],
    },
  ],
  a11y: [
    '使用原生 button 元素，Enter / Space 触发；聚焦显示内缩的 2px 焦点环。',
    '禁用态透明度降为 45% 并移除悬停反馈，文字不低于 12px。',
    '图标默认 aria-hidden，按钮文字提供可访问名称。',
    'loading 设置 aria-busy 并禁用按钮，图标仅作装饰。减少动态效果时降低旋转速度。',
  ],
};

export const iconButtonDoc: ComponentDoc = {
  name: { 'zh-CN': '图标按钮', 'en-US': 'Icon button' },
  summary: {
    'zh-CN': '只有图标的紧凑操作按钮，用于编辑、删除、刷新等已有清晰语境的次级操作。',
    'en-US': 'Compact icon-only action button for secondary actions with clear context such as edit, delete, and refresh.',
  },
  usage: ['icon 与 label 都必填；label 同时提供可访问名称和悬停提示。', '沿用按钮的 variant、pressed、disabled 与原生事件属性，尺寸固定为公共小按钮尺寸。', '文字不可省略的主操作使用按钮，不用图标替代。'],
  demos: [{
    title: '编辑、删除与禁用',
    code: `<IconButton icon="pencil" label="编辑" />
<IconButton icon="trash-2" label="删除" variant="danger" />
<IconButton icon="rotate-ccw" label="刷新" disabled />`,
    render: () => <>
      <IconButton icon="pencil" label="编辑" />
      <IconButton icon="trash-2" label="删除" variant="danger" />
      <IconButton icon="rotate-ccw" label="刷新" disabled />
    </>,
  }],
  api: [{ component: 'IconButton', props: [
    { name: 'icon', type: 'IconName', description: '必填，图标名称。' },
    { name: 'label', type: 'string', description: '必填，无障碍名称与悬停提示。' },
    { name: 'variant', type: "'default' | 'primary' | 'quiet' | 'danger'", default: "'default'", description: '与按钮共用视觉变体。' },
    { name: 'pressed', type: 'boolean', description: '切换状态，映射为 aria-pressed。' },
    { name: '…button 属性', type: "ComponentProps<'button'>", description: 'disabled / onClick / ref 等透传，默认 type="button"。' },
  ] }],
  a11y: ['使用原生 button，Enter / Space 可激活，label 提供可访问名称。', '禁用与焦点沿用公共按钮；图标本身对读屏隐藏。'],
};

export const backButtonDoc: ComponentDoc = {
  name: { 'zh-CN': '返回按钮', 'en-US': 'Back button' },
  summary: {
    'zh-CN': '返回上一级页面的图标按钮，统一20px 左尖括号图标、尺寸与焦点反馈。',
    'en-US': 'Icon button for returning to a parent page, with a consistent 20px left chevron, size and focus feedback.',
  },
  usage: [
    '放在页面工具栏的标题前，label 说明返回目标，导航与离开确认由调用方处理。',
    '沿用 IconButton 的尺寸与状态，默认 quiet；label 同时作为无障碍名称和悬停提示。',
  ],
  demos: [{
    title: '返回列表与禁用',
    code: `<BackButton label="返回列表" />\n<BackButton label="返回列表" disabled />`,
    render: () => <><BackButton label="返回列表" /><BackButton label="返回列表" disabled /></>,
  }],
  api: [{ component: 'BackButton', props: [
    { name: 'label', type: 'string', description: '必填，返回目标的无障碍名称和悬停提示。' },
    { name: 'variant', type: "'default' | 'primary' | 'quiet' | 'danger'", default: "'quiet'", description: '公共按钮变体。' },
    { name: '…button 属性', type: 'BackButtonProps', description: 'disabled / loading / onClick / ref 等透传，默认 type="button"。' },
  ] }],
  a11y: ['使用原生 button，Enter / Space 可激活，箭头图标为装饰，label 提供返回目标。',
    '忙碌和禁用状态由调用方提供，组件沿用公共按钮的焦点和加载反馈。'],
};
