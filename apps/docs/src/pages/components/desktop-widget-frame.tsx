import { DesktopWidgetFrame, Text } from '@xyzos/desk-ui';
import type { ComponentDoc } from '../../blocks/types';
import { GlassRefractionDemo } from './GlassRefractionDemo';
import refractionSource from './GlassRefractionDemo.tsx?raw';

export const doc: ComponentDoc = {
  name: { 'zh-CN': '桌面小组件容器', 'en-US': 'Desktop widget frame' },
  summary: {
    'zh-CN': '为网格小组件提供公共玻璃材质、标题、拖动区域和键盘可达的操作。',
    'en-US': 'Shared glass material, title, drag region, and keyboard-accessible actions for grid widgets.',
  },
  usage: [
    '容器填满父级网格单元；尺寸、位置、授权和持久化由宿主管理。',
    '交互正文使用 data-widget-interactive 标记；拖动只由宿主识别 data-widget-drag-handle 的区域触发。',
    '液态玻璃小组件默认静止。鼠标悬停时水纹持续流动，移出后淡出，轻触时泛起涟漪。disableRefraction 可关闭折射和水流。frameless 隐藏标题，showDragHandle 在底部居中显示拖动短条。',
  ],
  demos: [
    {
      title: '液态玻璃水流',
      description: '在 Desktop 上切换 liquidEffect。经典高光跟随指针，悬停水流还会在进度条下方显示水纹，移出后淡出。',
      layout: 'stack',
      code: refractionSource,
      render: () => <GlassRefractionDemo />,
    },
    {
      title: '带标题的小组件',
      layout: 'stage',
      code: '<DesktopWidgetFrame title="Overview" icon="gauge"><Text>Ready</Text></DesktopWidgetFrame>',
      render: () => (
        <DesktopWidgetFrame title="Overview" icon="gauge">
          <Text>Ready</Text>
        </DesktopWidgetFrame>
      ),
    },
  ],
  api: [
    {
      component: 'DesktopWidgetFrame',
      props: [
        { name: 'title', type: 'string', description: '标题与容器默认的无障碍名称。' },
        { name: 'icon / image', type: 'IconName / string', description: '可选的标题图标或图片地址。' },
        { name: 'compact', type: 'boolean', default: 'false', description: '紧凑间距。' },
        { name: 'frameless', type: 'boolean', default: 'false', description: '无标题且正文铺满容器。' },
        { name: 'showDragHandle', type: 'boolean', default: 'false', description: '无标题模式显示底部短条，桌面网格统一提供手柄。' },
        { name: 'dragHandleLabel', type: 'string', description: '拖动区域名称，默认沿用标题。' },
        { name: 'disableRefraction', type: 'boolean', default: 'false', description: '关闭折射、水流、触摸涟漪和跟随光点，适合 iframe。' },
        { name: 'actions', type: 'readonly DesktopCardAction[]', description: '带名称、图标、禁用状态和回调的操作。' },
        { name: 'cardStyle / tilt', type: 'DesktopCardStyle / boolean', description: '公共卡片材质与可选的跟随高光。' },
      ],
    },
  ],
  a11y: [
    '系统开启减少动态效果、减少透明度、高对比度或强制颜色时停用水流。',
    '容器使用 article 和可访问名称，操作按钮支持 Tab、Enter 和 Space。',
    '拖动由宿主实现，同时提供键盘移动或等效菜单操作；正文中的交互控件不得被拖动吞掉。',
    '宿主负责锁屏清理、iframe 沙箱和内容权限。',
  ],
};
