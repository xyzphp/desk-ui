import type { ComponentDoc } from '../../blocks/types';
import { MarkdownVisualEditorDemo } from './MarkdownVisualEditorDemo';
import source from './MarkdownVisualEditorDemo.tsx?raw';

export const markdownVisualEditorDoc: ComponentDoc = {
  name: { 'zh-CN': 'Markdown 可视化编辑', 'en-US': 'Markdown visual editor' },
  summary: {
    'zh-CN': '直接在渲染结果上编辑 Markdown，图片可以拖动调整宽度并设置每行数量。',
    'en-US': 'Edits Markdown directly in its rendered form, with draggable image widths and images per row.',
  },
  usage: [
    '与源码输入框配合使用：mode 为 edit 时本组件隐藏，由宿主显示自己的输入框；为 split 或 preview 时可以直接在预览里编辑。',
    '没有改动的区块写回原来的源码，不会改写用户的 Markdown 格式。',
    'value 是当前源码，renderSource 是用来渲染的源码。onChange 的 syncPreview 为 false 时只更新 value，否则光标会丢失。',
    '撤销、插入等外部改动要同时更新 value 和 renderSource，并让 restore.revision 加一，组件会把光标放回指定位置。',
    '图片必须列在 media 里才会显示，引用格式与 MarkdownView 相同；粘贴和拖入的文件交给 onUploadFiles，组件不发请求。',
    '粘贴的文字按纯文本插入，不带入外部样式。',
  ],
  demos: [{ title: '直接编辑正文与图片', layout: 'stack', code: source, render: () => <MarkdownVisualEditorDemo /> }],
  api: [
    {
      component: 'MarkdownVisualEditor',
      props: [
        { name: 'value', type: 'string', description: '当前的 Markdown 源码。' },
        { name: 'renderSource', type: 'string', description: '用来渲染的源码；直接输入时保持不变。' },
        {
          name: 'media',
          type: 'Readonly<Record<string, MarkdownMedia>>',
          description: '允许显示的图片与附件；没有列出的引用不会加载，也不会写回源码。',
        },
        {
          name: 'mode',
          type: "'edit' | 'split' | 'preview'",
          description: 'edit 时隐藏，另外两种可以在预览里编辑。',
        },
        { name: 'editable', type: 'boolean', description: '是否可以编辑；只读时没有内容会显示空状态。' },
        { name: 'busy', type: 'boolean', default: 'false', description: '保存或上传中，暂停编辑。' },
        { name: 'selection', type: 'readonly [number, number]', description: '选区在源码里的起止位置。' },
        {
          name: 'restore',
          type: '{ revision: number; start: number; end: number }',
          description: 'revision 变化时把光标放回 start 至 end。',
        },
        { name: 'panelHost', type: 'HTMLElement | null', description: '图片设置显示在哪里；为空时不显示。' },
        { name: 'maxLength', type: 'number', description: '源码最多多少个字符。' },
        { name: 'maxLengthMessage', type: 'string', description: '超过上限时交给 onError 的提示。' },
        {
          name: 'editableLabel / readonlyLabel',
          type: 'string',
          description: '可编辑与只读时的可访问名称。',
        },
        {
          name: 'onChange',
          type: '(value: string, start: number, end: number, syncPreview?: boolean) => void',
          description: '内容变化。syncPreview 为 false 表示内容来自预览本身，不要更新 renderSource。',
        },
        { name: 'onSelection', type: '(start: number, end: number) => void', description: '选区变化。' },
        {
          name: 'onUploadFiles',
          type: '(files: readonly File[], start: number, end: number) => void',
          description: '粘贴或拖入文件，附带插入位置。',
        },
        { name: 'onHistory', type: '(direction: -1 | 1) => void', description: '撤销为 -1，重做为 1。' },
        {
          name: 'onFormat',
          type: "(format: 'bold' | 'italic' | 'link') => void",
          description: '按下加粗、斜体或链接的快捷键。',
        },
        { name: 'onError', type: '(message: string) => void', description: '超过长度或图片宽度无效时的提示。' },
        {
          name: 'labels',
          type: 'LabelOverrides<MarkdownVisualEditorLabels>',
          description: '图片设置与空状态的文字，默认取界面语言。',
        },
      ],
    },
    {
      component: 'MarkdownVisualEditorHandle',
      props: [
        {
          name: 'selection()',
          type: 'MarkdownVisualSelection',
          description: '把当前内容转成 Markdown，并给出选区在源码里的位置。',
        },
        { name: 'focus()', type: 'void', description: '聚焦编辑区。' },
      ],
    },
  ],
  a11y: [
    '可编辑时是带名称的多行文本框，只读时是文档；保存中标记为忙碌。',
    '图片可用键盘聚焦，回车或空格打开设置，退格或删除键移除图片。',
    '宽度滑块支持方向键，每次 16 像素，按住 Shift 为 64 像素，Home 和 End 到最小与最大宽度。',
  ],
};
