import type { ComponentDoc } from '../../blocks/types';
import { SortableBoardDemo } from './SortableBoardDemo';
import source from './SortableBoardDemo.tsx?raw';

export const sortableBoardDoc: ComponentDoc = {
  name: { 'zh-CN': '看板拖动', 'en-US': 'Sortable board' },
  summary: {
    'zh-CN': '多列看板的拖动排序：条目在列内与列之间移动、整列横向移动，带让位滑动、弹簧落位、边缘自动滚动与键盘移动。',
    'en-US':
      'Drag sorting for multi-column boards: move items within and across columns and move whole columns, with sliding neighbours, a spring drop, edge auto-scroll, and keyboard moves.',
  },
  usage: [
    '手机模式给看板根节点设置 data-phone-board，横滑时靠近列首自动对齐。拖动卡片或整列时暂时关闭吸附。',
    '多选时给选中条目设置 data-board-selected。拖动其中一项时，选中条目收拢为带数量的卡叠并共同退出落点计算。宿主按选择集合一次提交移动。',
    'useSortableBoard 不接管渲染，按 data 属性约定工作：解构出 ref 挂到看板滚动容器（解构后 dragging、message 可在渲染中读取）；列是同级的 [data-board-column="id"]，列头拖动区为 [data-board-column-handle]；条目是 [data-board-items] 的直接子元素 [data-board-item="id"]。',
    '[data-board-locked] 的列不能拖动，并形成边界，其他列不能越过；条目仍可放进固定列。输入控件与 [data-board-no-drag] 内按下不会开始拖动，按钮和链接可以拖动，拖动后的那次点击会被吞掉。',
    '鼠标 / 笔按下移动 4px 后开始拖动（threshold 可调），触屏保持原生滚动，用键盘移动代替。原位条目隐藏，同尺寸的占位顶上；其他条目用 FLIP 平滑让位，影子跟随指针并轻微放大、倾斜。',
    '松手时 onMove 给出 { type: "item", id, from, to, before, index } 或 { type: "column", id, before, index }，before 为 null 表示放到末尾。宿主应同步更新数据（乐观更新），保存与冲突处理由宿主负责；返回 false 表示拒绝，条目弹回原位。',
    'version 填看板结构的版本，例如按顺序拼出的列与条目 ID。版本变化时影子与占位才移除，条目从影子的位置弹到新位置；内容变化而结构不变时保持同一个值，进行中的拖动不受影响。宿主 1.2 秒内没有更新版本时直接收起影子。',
    '靠近看板左右边缘或列的上下边缘时自动滚动，越靠近越快。拖动期间看板带 data-board-dragging，可据此关闭悬停效果；平滑滚动在拖动期间自动关闭。',
    'Esc、失去焦点、pointercancel 或 disabled 变为 true 时取消，影子弹回原位。prefers-reduced-motion 下不做让位、落位动画与倾斜。',
  ],
  demos: [{ title: '列内、跨列与整列移动', layout: 'stack', code: source, render: () => <SortableBoardDemo /> }],
  api: [
    {
      component: 'useSortableBoard',
      props: [
        { name: 'version', type: 'unknown', description: '必填，看板结构的版本；变化时落位并归还键盘焦点。' },
        {
          name: 'onMove',
          type: '(move: SortableBoardMove) => boolean | void',
          description: '必填，松手或键盘移动时回调一次；返回 false 表示拒绝。',
        },
        {
          name: 'disabled',
          type: 'boolean',
          default: 'false',
          description: '禁用时不开始新的拖动，进行中的拖动取消。',
        },
        {
          name: 'threshold',
          type: 'number',
          default: '4',
          description: '鼠标 / 笔按下后开始拖动所需的移动距离（px）。',
        },
        {
          name: 'destinationId',
          type: '(id: string, column: string) => string',
          description: '条目 ID 随列变化时，返回目标条目的 ID，用于落位和焦点恢复。',
        },
        {
          name: 'ghostClassName / placeholderClassName',
          type: 'string',
          description: '追加到影子与占位上的类名，宿主可调整外观。',
        },
        {
          name: 'labels',
          type: 'Partial<SortableBoardLabels>',
          description: '移动播报、取消与键盘说明，读取 ConfigProvider。',
        },
      ],
    },
    {
      component: '返回值',
      props: [
        { name: 'ref', type: '(node: HTMLElement | null) => void', description: '挂到看板的滚动容器。' },
        {
          name: 'dragging',
          type: '{ type: "item" | "column"; id: string } | null',
          description: '拖动中（含松手后的落位）为当前对象，可用于暂停实时刷新。',
        },
        { name: 'message', type: 'string', description: '移动完成或取消的播报，放进 role="status" 的区域。' },
        { name: 'instructions', type: 'string', description: '键盘移动说明，经 aria-describedby 关联到看板。' },
      ],
    },
  ],
  a11y: [
    '聚焦条目（或其中的按钮）后 Alt 加上下方向键在列内移动，Alt 加左右方向键移到相邻列的同一位置；聚焦列头后 Alt 加左右方向键移动整列。',
    '键盘移动后焦点回到移动的条目：条目内带 [data-board-focus="key"] 的元素按同一 key 恢复，否则回到条目或列头里第一个可聚焦元素。',
    '移动结果与取消通过 message 播报；输入框内的 Alt 加方向键保留给文字编辑，不触发移动。',
  ],
};
