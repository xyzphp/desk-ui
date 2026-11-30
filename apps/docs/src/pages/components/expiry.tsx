import type { ComponentDoc } from '../../blocks/types';
import { ExpiryDemo } from './ExpiryDemo';
import source from './ExpiryDemo.tsx?raw';

export const countdownProgressDoc: ComponentDoc = {
  name: { 'zh-CN': '倒计时进度', 'en-US': 'Countdown progress' },
  summary: {
    'zh-CN': '标签、剩余时间与细进度条的受控组合。',
    'en-US': 'Controlled label, remaining time, and thin progress track.',
  },
  usage: [
    '宿主计算剩余时间并负责刷新，remaining 和 duration 使用相同单位。',
    '时间在右侧，标签在左侧。轨道复用 Progress，保持主题、真实周期和零值语义。',
  ],
  demos: [{ title: '周期刷新', code: source, render: () => <ExpiryDemo />, layout: 'stack' }],
  api: [
    {
      component: 'CountdownProgress',
      props: [
        { name: 'label / valueText', type: 'string', description: '左侧状态和右侧时间，均必填。' },
        { name: 'remaining / duration', type: 'number', description: '同单位的剩余量与完整周期，负值归零。' },
        {
          name: 'progressLabel / tone',
          type: 'string / DisplayTone',
          default: 'label / accent',
          description: '进度条名称和状态色。',
        },
      ],
    },
  ],
  a11y: ['进度保留范围、当前值与文本描述，时间变化不创建读屏实时播报。'],
};

export const expiringValueDoc: ComponentDoc = {
  name: { 'zh-CN': '临时值', 'en-US': 'Expiring value' },
  summary: {
    'zh-CN': '可复制的临时值、共享复制反馈与到期进度。',
    'en-US': 'Copyable temporary value with shared feedback and expiry progress.',
  },
  usage: [
    '宿主提供原值、显示值、剩余毫秒及复制能力，复制前再次校验有效期和权限。',
    'displayValue 仅控制排版，onCopy 收到 value 原文。hidden 遮蔽显示，复制动作按宿主授权执行。',
    'revealable 在复制旁显示眼睛按钮，hidden / onHiddenChange 受控，defaultHidden 初始化非受控状态；换值保留显隐选择。',
    '数字和操作区在空间不足时换行，保持完整短值与可访问的操作。',
    '到期后展示更新状态并禁用复制，宿主取得新值后更新属性。最后五秒使用警示色。',
  ],
  demos: [{ title: '临时值与到期提示', code: source, render: () => <ExpiryDemo value />, layout: 'stack' }],
  api: [
    {
      component: 'ExpiringValue',
      props: [
        {
          name: 'label / value / onCopy',
          type: 'string / string / CopyHandler',
          description: '内容名称、复制原文和注入复制能力，均必填。',
        },
        {
          name: 'displayValue / hidden',
          type: 'string / boolean',
          default: 'value / false',
          description: '分组显示文本和隐私遮蔽。',
        },
        { name: 'remainingMs / durationMs', type: 'number', description: '受控剩余时间与完整周期，单位毫秒。' },
        {
          name: 'revealable / defaultHidden / onHiddenChange',
          type: 'boolean / boolean / (hidden: boolean) => void',
          default: 'false / false / —',
          description: '显隐按钮、初始显隐与状态变化回调，切换不触发复制。',
        },
        {
          name: 'labels',
          type: 'Partial<ExpiringValueLabels>',
          description: '下次更新、更新中、复制名称及显示 / 隐藏，默认文案支持中英文。',
        },
      ],
    },
  ],
  a11y: [
    '数字与图标均为具名按钮，共享异步复制反馈。成功状态和错误可被读屏读取。',
    '剩余时间不逐秒播报，过期禁用操作。原值变化和卸载会使旧复制反馈失效。',
  ],
};
