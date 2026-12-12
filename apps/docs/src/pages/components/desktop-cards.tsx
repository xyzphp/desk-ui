import { ClockCard, DesktopCard, Text } from '@xyzos/desk-ui';
import type { ComponentDoc, PropSpec } from '../../blocks/types';
import { DesktopCardDemo, HeaderlessCardDemo, OverlayCardDemo } from './DesktopCardDemo';
import cardSource from './DesktopCardDemo.tsx?raw';
import { DesktopNoteDemo } from './DesktopNoteDemo';
import noteSource from './DesktopNoteDemo.tsx?raw';
import { DesktopNoteGalleryDemo } from './DesktopNoteGalleryDemo';
import noteGallerySource from './DesktopNoteGalleryDemo.tsx?raw';
import { DesktopNoteAIDemo } from './DesktopNoteAIDemo';
import noteAISource from './DesktopNoteAIDemo.tsx?raw';
import { ClockCardDemo } from './ClockCardDemo';
import clockSource from './ClockCardDemo.tsx?raw';
import { DesktopCardMotionDemo } from './DesktopCardMotionDemo';
import motionSource from './DesktopCardMotionDemo.tsx?raw';
import { DesktopCardStyleDemo, GlassSurfaceDemo } from './DesktopCardStyleDemo';
import styleSource from './DesktopCardStyleDemo.tsx?raw';
import { GlassRefractionDemo } from './GlassRefractionDemo';
import refractionSource from './GlassRefractionDemo.tsx?raw';
import { DesktopCardRailDemo } from './DesktopCardRailDemo';
import railSource from './DesktopCardRailDemo.tsx?raw';

export const desktopCardRailDoc: ComponentDoc = {
  name: { 'zh-CN': '桌面卡片分栏', 'en-US': 'Desktop card rail' },
  summary: {
    'zh-CN': '沿原站按实际高度分列；导航窄屏切换底部横向卡片轨道，并保留编辑与 iframe 状态。',
    'en-US':
      'Columns cards by actual height like the original site; switches to a horizontal card rail at the bottom on narrow screens while preserving edit and iframe state.',
  },
  usage: [
    '父容器需要明确高度和定位上下文。卡片按 items 顺序从右向左分列，默认宽 300px，父容器不超过 560px 时宽 240px。',
    '默认给主工作区保留 120px，达到宽度预算后继续放入最后一列，溢出的列支持独立纵向滚动。',
    'navigationMode 沿原站断点调整卡片宽度；可用空间不超过 960px 时切为底部横向滚动轨道，并通过 onOccupiedHeightChange 回报内容占位。',
    '项目 id 必须唯一且稳定。换列和顺序调整使用稳定 portal 容器，支持 moveBefore 的浏览器保留 iframe 页面与焦点。旧浏览器回退插入节点，可能重新加载 iframe。',
    '支持首次就传入非空列表；移除一项只卸载该项，其他卡片保留节点。示例可隐藏首张卡片后继续编辑其余草稿，再恢复该卡片。',
    '数据读取、授权、锁屏清理、拖动排序与偏好保存由宿主处理，组件只提供布局和实际占位宽度回调。',
  ],
  demos: [
    { title: '自动分列、导航横栏与保留草稿', layout: 'stage', code: railSource, render: () => <DesktopCardRailDemo /> },
  ],
  api: [
    {
      component: 'DesktopCardRail',
      props: [
        {
          name: 'items',
          type: 'readonly DesktopCardRailItem[]',
          description: '稳定且唯一的 id 与 content，按顺序从右向左布局。',
        },
        { name: 'header', type: 'ReactNode', description: '卡片栏操作区，可组合 DesktopCardToolbar。' },
        {
          name: 'minimumWorkspace',
          type: 'number',
          default: '120',
          description: '计算最多列数时为主工作区保留的宽度。',
        },
        {
          name: 'navigationMode',
          type: 'boolean',
          default: 'false',
          description: '沿原站导航响应式布局：宽屏右侧分栏，窄屏改为底部横向轨道。',
        },
        {
          name: 'onOccupiedWidthChange',
          type: '(width: number) => void',
          description: '报告卡片及右侧留白、列间距的实际占位，隐藏时为 0。',
        },
        {
          name: 'onOccupiedHeightChange',
          type: '(height: number) => void',
          description: '导航横向轨道报告底部实际占位；其他布局或隐藏时为 0。',
        },
        {
          name: 'hidden / labels / …div 属性',
          type: '原生属性 / { list?: string; column?: (index: number) => string }',
          description: '隐藏保留卡片节点；卡片列表和列名称也可通过 ConfigProvider 配置。',
        },
      ],
    },
  ],
  a11y: [
    '溢出列或窄屏横向轨道可通过 Tab 聚焦并用键盘滚动。',
    '卡片的 DOM 阅读顺序按 items 顺序排列；分栏模式从右向左、每列从上到下。',
    '重排后保留卡片组件状态，提供原生 focus-visible 提示，卡片内部交互由各组件负责。',
  ],
};

const cardProps: PropSpec[] = [
  {
    name: 'headerless',
    type: 'boolean',
    default: 'false',
    description: '纯正文卡片，省略标题栏并保持展开。宿主提供 aria-label，标题栏键盘 / 拖动处理改由卡片表面接收。',
  },
  {
    name: 'dragHandle',
    type: 'ReactNode',
    description: '标题栏独立拖动按钮插槽；WidgetLayout 复用，不把整个标题设为按钮。',
  },
  {
    name: 'onHeaderDrag',
    type: '(gesture: DesktopCardDrag) => void',
    description: '标题或空白处按住移动超过 4px 后回调 move，松开回调 drop，取消回调 cancel。位置由宿主计算。',
  },
  {
    name: 'title / icon / meta',
    type: 'ReactNode / IconName / ReactNode',
    description: 'title 必填，标题、图标和头部附加数据。',
  },
  {
    name: 'image',
    type: 'string',
    description: '真实图标资源；存在时优先于 icon，用于扩展应用等卡片。',
  },
  {
    name: 'actions',
    type: 'readonly DesktopCardAction[]',
    description: '{ id, label, icon, disabled?, onClick }，操作为不提交表单的原生按钮。',
  },
  {
    name: 'collapsed / defaultCollapsed / onCollapsedChange',
    type: 'boolean / boolean / (value: boolean) => void',
    default: '未提供 / false',
    description: '受控 / 非受控折叠，正文节点保留，不清空草稿。',
  },
  {
    name: 'collapsible / labels / summary',
    type: 'boolean / Partial<DesktopCardLabels> / ReactNode',
    default: 'true / 中文',
    description: '折叠入口、{ collapse, expand } 和折叠摘要。',
  },
  {
    name: 'bodyProps',
    type: "ComponentProps<'div'>",
    description: '正文滚动容器属性；便签默认复用公共隐藏滚动条样式。',
  },
  { name: 'footer / children', type: 'ReactNode', description: '附加操作 / 状态与主体内容。' },
  {
    name: 'cardStyle',
    type: "'frosted' | 'liquid' | 'clear' | 'refractive'",
    default: '继承 Desktop（frosted）',
    description:
      '材质偏好，浅色按最近主题边界回退毛玻璃，暗色可用液态与通透玻璃；折射玻璃亮暗都可用，在毛玻璃或液态玻璃上叠加边缘折射，鼠标移入时高光转向鼠标并出现彩虹光晕。variant="solid" 与纸张便签使用不透明底板，不折射。',
  },
  {
    name: 'variant',
    type: "'glass' | 'solid' | 'overlay'",
    default: "'glass'",
    description: 'glass 跟随桌面材质，solid 为实色面板，overlay 为壁纸上的轻毛玻璃，使用白字。',
  },
  {
    name: 'tilt',
    type: 'boolean',
    default: '液态与通透玻璃为 true',
    description: '开启鼠标跟随倾斜，毛玻璃和 overlay 可显式开启。solid、纸张、触摸与减少动态效果保持静止。',
  },
  {
    name: 'headerProps / …article 属性',
    type: '原生属性',
    description: '宿主可设置标题栏焦点及键盘移动。内置拖动会避开按钮和编辑控件。',
  },
];
const hostBoundary =
  '独立迁移站与这些示例共用组件。宿主负责账号权限、卡片位置和顺序、恢复与保存，锁屏或退出时清理私有内容和异步回调。';

export const desktopCardDoc: ComponentDoc = {
  name: { 'zh-CN': '桌面卡片', 'en-US': 'Desktop card' },
  summary: {
    'zh-CN': '时钟、待办与扩展应用共用的桌面卡片壳，统一标题、动作、折叠和底栏。',
    'en-US':
      'Shared desktop card shell for clocks, todos, and extension apps, unifying title, actions, collapse, and footer.',
  },
  usage: [
    '壁纸上的表单可用 variant="overlay"，采用 10% 白色底色、20px 背景模糊、白色主文字和渐隐边缘高光，字形配暗色阴影。输入框和实色按钮使用当前主题的底色与文字。',
    'Desktop 的 wallpaperContrast="enhanced" 为浅色白字工作区采用 10% 壁纸蒙版、48% 深灰面板和 96% 白色次要文字。overlay 固定为轻毛玻璃；切换 Desktop 材质不会改变它。非卡片侧栏可使用公共 ds-frosted-overlay 类，共享底色、背景滤镜、文字和表单令牌，容器负责宽度、边框与圆角。',
    '默认毛玻璃（frosted）的卡片、时钟、卡片便签和工具条共用 overlay 的 10% 白色底色、20px 背景模糊、白色文字与渐隐边缘高光。显式指定 frosted 时在当前卡片边界重新应用材质。',
    '浅色主题统一使用毛玻璃，暗色支持 cardStyle="liquid" 与 cardStyle="clear"。液态玻璃采用薄透底色、10px 柔化与方向性边缘反光，通透玻璃采用 12% 深色底色与 6px 柔化。玻璃使用白色主文字、浅白次要文字与暗色字形阴影，实色控件与纸张使用主题前景。',
    '折射玻璃（cardStyle="refractive"）亮暗都可用：底层在浅色为毛玻璃、暗色为液态玻璃，Chromium 内核浏览器再用 SVG 滤镜叠加边缘折射、红绿蓝色散与按法线计算的立体高光，中间模糊降到 4px，弹层与通知为 12px。卡片、登录与锁屏账号卡片、Dock 与任务栏在鼠标移入时高光转向鼠标，并显示跟随鼠标、色相随位置流转的彩虹光晕；菜单栏、开始菜单、弹层与通知只折射边缘。其他浏览器、强制颜色、增加对比度与减少透明度时只显示底层玻璃，减少动态效果时光晕不做淡入淡出。',
    '自定义玻璃表面可用 useGlassRefraction(ref, { pointer })：表面 CSS 声明 --ds-refraction-surface（原有背景滤镜，none 表示不折射）、--ds-refraction-tint（单一底色）与可选的 --ds-refraction-blur，再把返回的 style 合并到元素上。宿主发给扩展应用的 appearance.cardStyle 使用 desktopGlassMaterial(preferred, dark)，折射玻璃按底层材质发送。',
    'Desktop、独立卡片和工具条读取最近的 data-theme 边界，显式指定的材质同样遵循浅色回退。宿主保存原偏好，使用 resolveDesktopCardStyle(preferred, dark) 和 useDesktop().dark 显示有效值，切回暗色恢复偏好。',
    '液态玻璃和通透玻璃卡片在精细鼠标悬停时按指针位置轻微 3D 倾斜，两个轴各限制为 2.5°。局部边缘光点跟随指针，移出后平滑回正。坐标更新共用一个动画帧和稳定的悬停区域。',
    'tilt 可为毛玻璃和 overlay 开启同一倾斜交互。独立侧栏可使用 useDesktopCardTilt(root, enabled, maxAngle)，并添加 ds-glass-tilt 类与 data-card-tilt 属性，maxAngle 范围为 0–2.5°。',
    '表面用 CSS 模拟玻璃透色、反光与厚度。减少透明度或增加对比度时使用实色底与清晰边框；减少动态效果时停止倾斜和跟随光点，保留静止材质。',
    '缺少标准或 WebKit 背景滤镜时，外层表面、内卡片、输入与选中状态统一使用主题底色和文字。Windows 可按 Win+U，在辅助功能的视觉效果中开启透明效果与动画效果。',
    'useVisualEffectsPreferences() 返回背景滤镜的 CSS 支持情况及减少动画、减少透明度、增加对比度、强制颜色状态，系统偏好变化时同步更新。宿主可结合 HelpTip 提供设置引导，滤镜支持状态只描述 CSS 能力。',
    '标题与操作布局一致，主体通过 children 组合已有 List、Checkbox、Progress 等；独立迁移站已取消备忘录，原站来源仍用于说明组件设计。',
    '三种材质示例中的“打开弹窗”用于核对主题边界，弹窗采用与自身底板配套的文字和无字形阴影样式。',
    '自定义布局在 Desktop 内使用公共 ds-glass-surface 类，共享桌面卡片的材质、文字、边缘反光与辅助功能降级。宿主负责尺寸、间距和圆角。嵌套区组合 ds-glass-surface--inset，只叠加轻底色。',
    '折叠使用 hidden 保留正文节点；variant="solid" 可嵌入普通应用。宽度与桌面位置交给外层布局，不自动抢占整张桌面。',
    hostBoundary,
  ],
  demos: [
    { title: '直接拖动标题栏', layout: 'stage', code: motionSource, render: () => <DesktopCardMotionDemo /> },
    { title: '纯正文临时值', layout: 'stack', code: cardSource, render: () => <HeaderlessCardDemo /> },
    { title: '壁纸上的轻毛玻璃', layout: 'stage', code: cardSource, render: () => <OverlayCardDemo /> },
    { title: '待办卡片与折叠', layout: 'stage', code: cardSource, render: () => <DesktopCardDemo /> },
    { title: '玻璃材质切换', layout: 'stage', code: styleSource, render: () => <DesktopCardStyleDemo /> },
    { title: '卡片与自定义布局共用玻璃', layout: 'stack', code: styleSource, render: () => <GlassSurfaceDemo /> },
    {
      title: '折射玻璃（登录卡片）',
      description:
        '折射玻璃在毛玻璃（浅色）或液态玻璃（暗色）上叠加边缘折射、色散与立体高光，鼠标移入时高光转向鼠标并出现彩虹光晕。仅 Chromium 内核浏览器生效，其他浏览器显示底层玻璃。',
      layout: 'stack',
      code: refractionSource,
      render: () => <GlassRefractionDemo />,
    },
    {
      title: '应用中的不透明卡片',
      layout: 'stack',
      code: `<DesktopCard title="工作记录" icon="file-text" variant="solid" summary="共两项记录"><Text>准备周报与下周计划。</Text></DesktopCard>`,
      render: () => (
        <DesktopCard title="工作记录" icon="file-text" variant="solid" summary="共两项记录">
          <Text>准备周报与下周计划。</Text>
        </DesktopCard>
      ),
    },
  ],
  api: [
    { component: 'DesktopCard', props: cardProps },
    {
      component: 'useDesktopCardTilt(root, enabled, maxAngle?)',
      props: [
        {
          name: 'root',
          type: 'RefObject<HTMLElement | null>',
          description: '稳定的表面 ref，挂载后注册监听，卸载清理。',
        },
        {
          name: 'enabled',
          type: 'boolean',
          description: '关闭时清理倾斜与指针光点。公共 CSS 通过 ds-glass-tilt 类和 data-card-tilt 属性启用。',
        },
        {
          name: 'maxAngle',
          type: 'number',
          default: '2.5',
          description: '每轴最大角度，限制为 0–2.5°。较大侧栏可使用 0.6°。',
        },
      ],
    },
    {
      component: 'useGlassRefraction(ref, options?)',
      props: [
        {
          name: 'ref',
          type: 'RefObject<HTMLElement | null>',
          description: '玻璃表面；元素晚于组件出现（弹层打开）或被替换时自动接上，卸下时移除滤镜。',
        },
        {
          name: 'options.enabled',
          type: 'boolean',
          default: '所在 Desktop 为折射玻璃',
          description: '是否启用。浏览器不支持、强制颜色、增加对比度或减少透明度时始终不启用。',
        },
        {
          name: 'options.pointer',
          type: 'boolean',
          default: 'false',
          description: '鼠标移入时高光转向鼠标，并显示跟随鼠标的彩虹光晕；只响应鼠标。',
        },
        {
          name: 'options.materialKey',
          type: 'string',
          description: '材质在 Desktop 之外变化时（例如卡片自己的 cardStyle）换一个值，重新读取 CSS 变量。',
        },
        {
          name: 'options.strength / bezel / dispersion / blur / highlight / glow',
          type: 'number',
          default: '48 / 64 / 6 / 令牌 / 0.3 / 0.3',
          description:
            '位移、边缘宽度、色散（px），中间模糊（px，缺省读 --ds-refraction-blur），高光与光晕强度（0–1）。边缘最多取短边的 40%，位移与色散同比缩小。',
        },
        {
          name: '返回值',
          type: '{ supported, reduced, active, style }',
          description:
            '把 style 合并进元素原有 style（可用 withRefraction）。supportsGlassRefraction() 单独判断浏览器能力。',
        },
      ],
    },
    {
      component: 'useVisualEffectsPreferences()',
      props: [
        {
          name: 'backdropFilter',
          type: 'boolean',
          description: '支持标准或 WebKit 背景滤镜时为 true。描述 CSS 语法支持，实际渲染取决于浏览器与图形环境。',
        },
        {
          name: 'reducedMotion / reducedTransparency / increasedContrast / forcedColors',
          type: 'boolean',
          description: '对应系统媒体查询的当前状态，监听变化并在卸载时清理。缺少检测接口时为 false。',
        },
      ],
    },
    {
      component: 'DesktopCardToolbar',
      props: [
        {
          name: 'title / children',
          type: 'string / ReactNode',
          description: '卡片栏名称及折叠、收起等操作，动作由宿主管理。',
        },
        {
          name: 'cardStyle',
          type: "'frosted' | 'liquid' | 'clear' | 'refractive'",
          default: '继承 Desktop（frosted）',
          description: '工具条材质偏好，未传时继承外层 Desktop，浅色回退毛玻璃；折射玻璃只折射边缘，不跟随鼠标。',
        },
      ],
    },
  ],
  a11y: [
    '卡片使用 article 并关联 h3 标题；折叠按钮带 aria-expanded / aria-controls，所有图标操作有名称。',
    '拖动或按压时回正，键盘操作沿用原有焦点。触摸和系统减少动态效果时采用静止表面。毛玻璃默认静止，可显式开启 tilt。',
    '标题栏聚焦后，Escape 可取消当前拖动。宿主可用 headerProps 提供键盘移动和位置播报。',
    '深浅主题及强制颜色保留边框回退。',
  ],
};

export const desktopNoteDoc: ComponentDoc = {
  name: { 'zh-CN': '桌面便签', 'en-US': 'Desktop note' },
  summary: {
    'zh-CN': '复用桌面卡片的便签视图，支持纯文本草稿、五种纸张色、折叠及卡片形态切换。',
    'en-US':
      'Note view reusing the desktop card shell, with plain-text drafts, five paper colors, collapse, and card form switching.',
  },
  usage: [
    'value / defaultValue 与 onValueChange 管理纯文本草稿；颜色、折叠可分别受控。组件不执行自动保存、不请求 AI，也不读取其他便签。',
    'placement="note" 展示原系统五色纸张；placement="card" 使用卡片栏玻璃底板，切换保留同一输入节点与纸张选择。',
    '通透玻璃的卡片形态使用明亮正文与完整不透明度的占位文字，透明文本区沿用暗色字形阴影。纸张和实色内容通过 --ds-theme-text / --ds-theme-text-2 继承主题前景。',
    '标题编辑由宿主组合 Input；leadingTools 将添加图片放在色卡左侧，tools 放在右侧。图库使用独立 AnchorPopover，不放入 children 撑开正文；已选图片网格仍由 children 承载。',
    '自由便签沿原站 42px 标题栏、72px 起始正文与 460px 总高度；正文溢出滚动、底栏保留。输入框不再触发整张便签描边。支持 field-sizing 时随文字增高，默认上限 4000 字。',
    hostBoundary,
    'AI 入口由宿主通过 tools 组合，inputProps.ref 读取选区。迁移站使用原站独立文本接口，只发送选区或正文，不发送标题与图片；结果、撤销和自动保存仍由宿主处理。下方 AI 示例只使用本地固定结果。',
  ],
  demos: [
    {
      title: '拖动、切换外观与折叠摘要',
      layout: 'stage',
      code: motionSource,
      render: () => <DesktopCardMotionDemo note />,
    },
    { title: '纸张、卡片形态与失败保留', layout: 'stage', code: noteSource, render: () => <DesktopNoteDemo /> },
    {
      title: '原站底栏与独立图库浮层',
      layout: 'stage',
      code: noteGallerySource,
      render: () => <DesktopNoteGalleryDemo />,
    },
    {
      title: 'AI 结果应用与撤销（本地模拟）',
      layout: 'stage',
      code: noteAISource,
      render: () => <DesktopNoteAIDemo />,
    },
  ],
  api: [
    {
      component: 'DesktopNote',
      props: [
        ...cardProps.filter(
          (item) => !['footer / children', 'variant', 'collapsible / labels / summary'].includes(item.name),
        ),
        {
          name: 'value / defaultValue / onValueChange',
          type: 'string / string / (value: string) => void',
          default: "''",
          description: '正文草稿，真实 input 变化才回调；非受控原生表单 reset 恢复初始草稿并回调。',
        },
        {
          name: 'showColors',
          type: 'boolean',
          description: '默认显示颜色选择器；设为 false 时隐藏入口，保留已选纸张颜色。',
        },
        {
          name: 'color / defaultColor / onColorChange',
          type: 'DesktopNoteColor / DesktopNoteColor / (color) => void',
          default: "未提供 / 'yellow'",
          description: 'yellow、blue、green、pink、white；切换样式不写业务数据。',
        },
        {
          name: 'placement / readOnly / disabled / maxLength',
          type: "'note' | 'card' / boolean / boolean / number",
          default: "'note' / false / false / 4000",
          description: '摆放外观、编辑边界和最大输入长度。',
        },
        {
          name: 'imageCount',
          type: 'number',
          default: '0',
          description: '折叠摘要显示图片数量。图片由宿主通过内容插槽渲染。',
        },
        {
          name: 'labels / collapsible',
          type: 'LabelOverrides<DesktopNoteLabels> / boolean',
          default: '中文 / true',
          description: '折叠、展开、输入、颜色、占位及 images(count) 文案。',
        },
        {
          name: 'children / leadingTools / tools / status / error / inputProps',
          type: 'ReactNode / ReactNode / ReactNode / ReactNode / ReactNode / textarea 属性',
          description:
            '附加图片内容、色卡前的附件操作、右侧操作、保存状态 / 错误、原生 name / form / ref 等；宿主管理请求与重试。',
        },
      ],
    },
  ],
  a11y: [
    '纯文本经原生 textarea 编辑，标签、错误和状态关联；保留输入法及原生撤销。',
    '颜色按钮带名称和 aria-pressed，勾选标记区分选中，不只靠色彩。',
    '正文聚焦时用底部细线提示编辑位置，强制颜色模式保留系统焦点框；失败与折叠不清空草稿。',
  ],
};

export const clockCardDoc: ComponentDoc = {
  name: { 'zh-CN': '时钟卡片', 'en-US': 'Clock card' },
  summary: {
    'zh-CN': '世界时钟的数字、表盘与日期展示，使用公共卡片壳和明确时区。',
    'en-US': 'World clock display with digits, dial, and date, using the shared card shell and explicit time zones.',
  },
  usage: [
    '独立桌面从现有世界时钟配置读取可见时区，复用卡片标题栏拖动、排序和折叠。clockZoneInfo 按传入的界面语言给出时区名称（缺省中文），并给出随夏令时变化的 UTC 偏移。',
    'now 必须由宿主注入 Date 或毫秒时间戳；组件不创建定时器。示例的秒级更新由示例自身管理，隐藏文档时暂停取新值，卸载清理计时器。',
    'timeZone 使用 IANA 时区名，Intl 负责夏令时；不根据时区名称手算小时偏移。无效日期、语言或时区显示 invalidLabel，不悄悄退回设备时区。',
    'analog 和 showSeconds 控制表盘及秒；折叠显示简短时间与日期，不自动播报每一秒。',
    'headerless 模式在正文内保留标题和 UTC 偏移。传入 display 可让不同时区的卡片共用同一套显示格式。',
    hostBoundary,
  ],
  demos: [
    { title: '世界时钟与时区切换', layout: 'stage', code: clockSource, render: () => <ClockCardDemo /> },
    {
      title: '无法解析的时刻',
      layout: 'stack',
      code: `<ClockCard title="时钟" now={NaN} variant="solid" invalidLabel="时间不可用" />`,
      render: () => <ClockCard title="时钟" now={NaN} variant="solid" invalidLabel="时间不可用" />,
    },
  ],
  api: [
    {
      component: 'ClockCard',
      props: [
        ...cardProps.filter(
          (item) => !['footer / children', 'collapsible / labels / summary', 'title / icon / meta'].includes(item.name),
        ),
        {
          name: 'title / now',
          type: 'ReactNode / Date | number',
          description: '必填，标题和当前时刻；number 为毫秒时间戳。',
        },
        {
          name: 'timeZone / locale',
          type: 'string',
          default: 'Asia/Shanghai / zh-CN',
          description: 'IANA 时区和 Intl 语言，不改变传入的 Date。',
        },
        {
          name: 'display',
          type: "Omit<MenuClockSettings, 'zone'>",
          description: '时间制式、秒、日期和星期；显式 showSeconds 优先。时区始终取 timeZone。',
        },
        {
          name: 'showSeconds / analog / invalidLabel',
          type: 'boolean / boolean / string',
          default: 'true / true / 时间不可用',
          description: '秒、表盘与无效输入提示。',
        },
        { name: 'compact', type: 'boolean', description: '用于设置页中的小尺寸桌面预览。' },
        {
          name: 'labels / collapsible / footer',
          type: 'Partial<DesktopCardLabels> / boolean / ReactNode',
          description: '共享卡片的折叠名称、折叠开关和附加底部内容。',
        },
      ],
    },
  ],
  a11y: [
    '可读数字时间使用 time 和完整 ISO 时刻，表盘仅作装饰。',
    '没有逐秒 live 区域，避免持续打断；宿主按可见性控制频率并在锁屏时清理。',
  ],
};
