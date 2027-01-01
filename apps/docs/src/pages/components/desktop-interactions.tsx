import type { ComponentDoc, PropSpec } from '../../blocks/types';
import { SelectionAreaDemo } from './SelectionAreaDemo';
import { DesktopIconGridDemo, DesktopPagerDemo } from './DesktopIconGridDemo';
import { WidgetLayoutDemo } from './WidgetLayoutDemo';
import { DockWorkspaceDemo } from './DockWorkspaceDemo';
import selectionSource from './SelectionAreaDemo.tsx?raw';
import iconSource from './DesktopIconGridDemo.tsx?raw';
import padSource from '../../site/DesktopPadGrid.tsx?raw';
import widgetSource from './WidgetLayoutDemo.tsx?raw';
import dockSource from './DockWorkspaceDemo.tsx?raw';

const layoutProps: PropSpec[] = [
  {
    name: 'layout / defaultLayout / onLayoutChange',
    type: 'readonly GridPlacement[] / … / (layout) => void',
    description: '受控或非受控位置；只在提交移动或层级变化时回调。',
  },
  {
    name: 'GridPlacement',
    type: '{ id, column, row, width?, height?, zIndex? }',
    description: '零起始列、行、跨度及层级；稳定 id。无效值按网格范围归一化。',
  },
  {
    name: 'disabled / labels',
    type: 'boolean / Partial<GridLayoutLabels>',
    description: '禁用布局操作与统一默认文案覆盖；不禁用宿主提供的业务内容。',
  },
];
const gridA11y = [
  '聚焦拖动入口后按 Alt 加方向键移动，Esc、失焦和 pointercancel 取消且不提交。',
  '松手才提交位置；布局或目录快照变化会取消旧手势，位置结果通过 status 播报。',
];

export const selectionAreaDoc: ComponentDoc = {
  name: { 'zh-CN': '框选区域', 'en-US': 'Selection area' },
  summary: {
    'zh-CN': '通过空白区域拖动选择已登记节点，提供追加选择与键盘全选。',
    'en-US': 'Selects registered nodes by dragging from empty areas, with additive selection and keyboard select-all.',
  },
  usage: [
    'cardStyle="liquid" 提供液态玻璃，面板的底色、背景柔化与边缘反光继承所在 Desktop。',
    '在可选择元素上标记 data-selection-id，value / onValueChange 维护稳定 id 集合。',
    '框选区域使用半透明强调色底和细边框，框内的图标与壁纸保持可见。',
    'children 可以是接收预览选择的函数，预览不等于提交；指针结束只回调一次，取消不改变宿主选择。',
    'Ctrl、Command 或 Shift 追加选择；禁用项与当前区域以外的已选 id 保留。内部按钮、输入、链接不启动框选。',
    '嵌套区域只管理自身登记节点；宿主在退出、锁屏或目录变化时卸载区域，不持久化私有选择内容。',
  ],
  demos: [{ title: '框选与追加选择', layout: 'stack', code: selectionSource, render: () => <SelectionAreaDemo /> }],
  api: [
    {
      component: 'SelectionArea',
      props: [
        {
          name: 'label / children',
          type: 'string / ReactNode | ((previewIds) => ReactNode)',
          description: '具名区域和内容，函数子节点用于显示草稿选中态。',
        },
        {
          name: 'value / defaultValue / onValueChange',
          type: 'readonly string[] / … / (ids: string[]) => void',
          description: '受控或非受控选择，回调仅提交有效变化。',
        },
        {
          name: 'disabled / disabledIds',
          type: 'boolean / readonly string[]',
          description: '整体禁用或排除的节点；也识别 data-selection-disabled="true"。',
        },
        {
          name: 'labels / …div 属性',
          type: 'Partial<SelectionAreaLabels> / ComponentProps<div>',
          description: '文案与原生属性；布局由宿主内容决定。',
        },
      ],
    },
  ],
  a11y: [
    '区域是可聚焦 group，Ctrl / Command 加 A 全选区域内可选节点，Esc 取消框选；不拦截输入控件的文本全选。',
    '子节点仍须提供各自的键盘选择入口。框选框对辅助技术隐藏，选中数量通过 status 播报。',
  ],
};

export const desktopIconGridDoc: ComponentDoc = {
  name: { 'zh-CN': '桌面图标网格', 'en-US': 'Desktop icon grid' },
  summary: {
    'zh-CN': '应用图标的自动排列、网格对齐、自由摆放、框选和成组拖动。',
    'en-US':
      'Auto arrangement, grid alignment, free placement, rubber-band selection, and group dragging for app icons.',
  },
  usage: [
    '手机桌面固定四列正方形网格，行数随可用高度调整。应用组可选方形或横向尺寸。拖动时钟右下角手柄可调整到整行宽度，三列小组件在手机上占四列，行数不变。',
    '触屏上从图标、小组件标题或正文左右轻扫翻页。列表内上下滑动滚动内容；底部贴边拖拽短条与右下角贴边缩放弧线默认隐藏，桌面端鼠标移入、聚焦或选中显示，移动端轻点选中该组件后显示。',
    '分页桌面用 DesktopPager，复用 items 和 onOpen，按容器大小从左到右分页。单击打开，横滑、拖动空白处或方向键翻页，长按拖动排序。',
    '手机上按住图标约 0.32 秒，看到图标放大后拖动。靠近屏幕边缘停留可跨页，原地松手打开菜单。',
    '打开应用组后，鼠标移入组名或触屏轻点组名即可编辑。点左上角「完成」或按回车保存，点右上角关闭也会保存。',
    '应用组和小组件共用桌面材质。切换浅色和深色模式后，桌面上的应用组与打开的面板都会跟随液态玻璃设置。',
    '图形、亮度、图标大小和笔画沿用 AppIcon 的 app 属性，选中态沿用公共桌面图标。',
    '按住图标直接拖动。网格对齐按图标占位加 14px 排列，自由摆放按 8px 微调。',
    '按住任一已选图标可拖动整组。非自动排列时保留组内间距，禁用图标不参与拖动。按住 Ctrl / Command / Shift 可将起拖图标一并带入。',
    '开启 autoArrange 后仅对图标按列紧凑排列并自动绕开桌面小组件，小组件保留已有坐标且可继续自由拖动；拖动图标或选中组会在落点插入并重排；Alt + 方向键可调整单个图标的顺序或移动小组件。',
    '非自动排列时松手整组避让边界和占用位置；自动排列时按落点插入顺序。布局变化只回调一次，取消保留原位。',
    '选中以半透明底色和加粗名称表示。拖动时隐藏选中底色与焦点提示，落点仅显示透明虚线轮廓。',
    '小组件拖动松手时不会误触内容；下次按下内部按钮或输入框时可以直接操作。',
    '小组件按动画帧跟随指针，吸附轮廓只在候选位置改变时更新；松手取最终坐标，取消或失焦清除位移。',
    '文档站桌面右键打开「查看 → 与网格对齐」。两种模式使用同一份位置；切换只换算显示，不提交位置。',
    '网格按最大应用图标尺寸确定格距，显隐小组件时保持格距。只有小组件时按 56px 图标计算。列数跟随容器宽度。缺失位置按列向下排列；空间不足时可增加 rows，宿主目录不丢失。',
    '全屏桌面可将滚动容器的 ref、图标数和图形尺寸传给 useDesktopIconViewport，再把返回的行、列和高度传给网格。',
    '单击选择，Ctrl / Command / Shift 切换追加；双击或 Enter 请求打开，空格选择，背景拖动框选。',
    '库不读写存储。宿主将 layout / selectedIds 纳入账号隔离的工作区恢复，并在 onOpen 内验证授权。',
  ],
  demos: [
    {
      title: '图标排列与应用组',
      description: '右键选中的文件，选择合成应用组。也可以把设置拖到文件中心，等边框亮起后松手。框选多个应用可一起拖入已有组。右键应用组可改名、调整大小和解散。拖动成员到桌面或另一个组即可移出或换组。',
      layout: 'stack',
      code: iconSource,
      render: () => <DesktopIconGridDemo />,
    },
    {
      title: '手机与平板分页桌面',
      description: '3×3 应用组内放了 10 个应用。拖到另一图标上排序，拖出组框移回桌面。底部短条移动整组或小组件，拖动右下角弧线可调整小组件或应用组大小，应用组支持四种方形和六种横向尺寸。',
      layout: 'stack',
      code: `// DesktopIconGridDemo.tsx\n${iconSource}\n// DesktopPadGrid.tsx\n${padSource}`,
      render: () => <DesktopPagerDemo />,
    },
  ],
  api: [
    {
      component: 'usePhoneDesktop()',
      props: [
        { name: '返回值', type: 'boolean', description: '手机浏览器或小尺寸触屏返回 true。直接启用分页桌面，隐藏布局切换，保留原有电脑偏好。' },
      ],
    },
    {
      component: 'DesktopPager',
      props: [
        {
          name: '--ds-pager-widget-unit',
          type: 'CSS length',
          description: '默认基准 116px，相邻卡片间距 16px。横屏最多 8×6，竖屏最多 6×8。空间不足时减少行列，添加小组件不改变网格上限。',
        },
        {
          name: 'items / label',
          type: 'readonly DesktopIconGridItem[] / string',
          description: '图标和小组件按数组顺序排列，容器需有高度。',
        },
        { name: 'pageLabel', type: '(page, total) => string', description: '分页按钮的无障碍名称，页码从 1 开始。' },
        { name: 'iconSize', type: 'number', description: '图标像素尺寸，默认 64。' },
        {
          name: 'groupMembers / onGroup',
          type: 'ReadonlyMap<string, readonly DesktopIconGridItem[]> / (source, target, layout) => void',
          description: '横向尺寸有 2×1、3×1、3×2、4×1、4×2、4×3。多格组内图标随数量缩放。1×1 保留缩略图。',
        },
        {
          name: 'onGroupReorder / onGroupMemberMove',
          type: '(group, source, target) => void / (member, group, target, layout) => void',
          description: '组内拖动或 Alt 加方向键触发排序，用 reorderGroup 保存顺序。拖出组框触发移出回调。展开面板可复用 useGroupOrder。',
        },
        {
          name: 'pageLayout / onPageLayoutChange',
          type: 'DesktopPageLayout / (layout) => void',
          description:
            'pages 保存每页的项目 ID，home 为首页索引。positions 保存各项的列和行，从 0 开始。拖至空格可留白，重叠时优先交换。',
        },
        {
          name: 'onBackgroundSwipe',
          type: "(direction: 'up' | 'down') => void",
          description: '单指从空白处上滑或下滑至少 64px 后松手触发。横向轻扫可翻页，第二指按下取消单指操作。',
        },
        {
          name: 'actionsRef / onBackgroundHold',
          type: 'Ref<DesktopPagerHandle> / (x, y) => void',
          description:
            '右键或长按空白处打开「管理桌面」，可添加、移动、设为首页。右键图标可跨页移动，移空后可确认删除空白页。菜单复用 DesktopPageMenu。',
        },
        {
          name: 'onOrderChange',
          type: '(ids: string[]) => void',
          description: '拖动或 Alt + 左右方向键提交新顺序，由宿主保存。',
        },
      ],
    },
    {
      component: 'GroupedDesktopGrid',
      props: [
        {
          name: 'groups / folderLabels / onLayoutChange',
          type: 'DesktopAppGroup[] / labels / (layout, groups) => void',
          description: '在 DesktopIconGrid 上启用应用组，由宿主一起保存位置和组成员。',
        },
      ],
    },
    {
      component: 'DesktopIconGrid',
      props: [
        {
          name: 'label / items',
          type: 'string / readonly DesktopIconGridItem[]',
          description: '区域名称；条目含 id、label、AppIconAppearance 类型 app 和 disabled。',
        },
        ...layoutProps,
        {
          name: 'autoArrange',
          type: 'boolean',
          default: 'false',
          description:
            '自动按列排列图标并跳过小组件占用格，小组件不参与自动排列；拖动或键盘移动会重排图标或自由移动小组件。',
        },
        {
          name: 'placementMode',
          type: "'grid' | 'free'",
          default: 'grid',
          description: '网格对齐或 8px 微步摆放；自由摆放回调的 column / row 可以是小数，宿主保存时保留精度。',
        },
        {
          name: 'columns / rows / rowHeight',
          type: 'number',
          default: '随容器 / 8 / 图标占位高度 + 14px',
          description: 'columns 限制最多可用列（1–128）；rows 为行数（1–1000）；可显式指定纵向格距。',
        },
        {
          name: 'minCanvasHeight',
          type: 'number',
          description: '宿主可传入可用高度，补足最后一行下方的空间；最多补不到一个格距，不增加网格行数。',
        },
        {
          name: 'selectedIds / defaultSelectedIds / onSelectionChange',
          type: 'readonly string[] / … / (ids) => void',
          description: '受控或非受控多选集合。',
        },
        {
          name: 'onOpen / …section 属性',
          type: '(item) => void / ComponentProps<section>',
          description: '打开请求与容器属性；组件不启动实际应用。',
        },
        {
          name: 'onItemContextMenu',
          type: '(item, point: { x: number; y: number }) => void',
          description: '图标右键菜单请求。鼠标使用指针坐标，键盘使用图标右上角坐标。菜单内容由宿主决定。',
        },
      ],
    },
  ],
  a11y: [
    ...gridA11y,
    'Alt + 方向键移动聚焦图标。菜单键或 Shift + F10 打开已配置的图标菜单。禁用图标不参与打开、框选或移动。',
  ],
};

export const widgetLayoutDoc: ComponentDoc = {
  name: { 'zh-CN': '小组件布局', 'en-US': 'Widget layout' },
  summary: {
    'zh-CN': '桌面卡片的网格位置、拖动和层级管理，保留内部编辑状态。',
    'en-US': 'Grid positions, dragging, and z-order management for desktop cards while preserving internal edit state.',
  },
  usage: [
    '适合允许重叠的独立卡片画布。和应用图标混排时使用 GroupedDesktopGrid，手机与平板分页使用 DesktopPager。两种布局都可在「桌面图标网格」中试用。',
    '每项通过 content 注入内容，卡片壳和标题操作复用 DesktopCard。',
    'width / height 指定网格跨度，允许卡片重叠，通过“移到最前”调整 zIndex。',
    '位置更新保留同 id 的内容节点，输入、滚动与业务按钮不会启动拖动；组件不添加全局快捷键。',
    '宿主保存位置、层级和业务草稿，锁屏 / 退出时清理敏感内容；本组件不写浏览器存储。',
  ],
  demos: [{ title: '卡片定位、层级与草稿', layout: 'stage', code: widgetSource, render: () => <WidgetLayoutDemo /> }],
  api: [
    {
      component: 'WidgetLayout',
      props: [
        {
          name: 'label / items',
          type: 'string / readonly WidgetLayoutItem[]',
          description: '条目含 id、title、icon、content、actions 与 disabled。',
        },
        ...layoutProps,
        {
          name: 'columns / rows / rowHeight',
          type: 'number',
          default: '6 / 8 / 112',
          description: '列 1–12，行 1–1000，行高 80–400px；列宽随容器变化。',
        },
        {
          name: '…section 属性',
          type: 'ComponentProps<section>',
          description: 'className、style 和原生事件。内容高度超出卡片时在卡片内滚动。',
        },
      ],
    },
  ],
  a11y: [...gridA11y, '拖动手柄与标题动作均为原生按钮，不把含输入控件的卡片标题设为交互角色。'],
};

export const dockWorkspaceDoc: ComponentDoc = {
  name: { 'zh-CN': '应用栏工作区', 'en-US': 'Dock workspace' },
  summary: {
    'zh-CN': '程序坞与任务栏共用的窗口预览、激活和应用顺序调整。',
    'en-US': 'Window previews, activation, and app order adjustments shared by the dock and taskbar.',
  },
  usage: [
    '需要窗口预览和独立排序区时使用 DockWorkspace。常驻应用栏使用「程序坞」中的 Dock 和 DockItem，Windows 布局见「任务栏」。',
    '外观由 Desktop 的 dockStyle 决定，沿用 AppIcon 图形。没有窗口时回调 onLaunch，有窗口时打开锚点预览。',
    '预览直接复用 WindowSwitcher；宿主提供已授权快照，并在激活回调中恢复、置顶或切换实际窗口。',
    '右侧手柄打开就地排序区，复用 SortableList 的拖动、触摸和键盘排序；完成按钮收起，不再创建一套排序行为；当外层 Desktop 设 cardStyle="liquid" 时，排序面板与排序项同步继承液态玻璃表面样式。',
    'order 可受控保存，目录外的未知 id 在排序回调中保留；禁用条目固定。隐藏或禁用时不显示预览。',
    '不查询真实窗口、不抓屏、不启动应用或持久化；宿主负责权限、账号隔离与锁屏清理。',
  ],
  demos: [
    { title: 'macOS 程序坞', layout: 'stage', code: dockSource, render: () => <DockWorkspaceDemo /> },
    {
      title: 'Windows 任务栏',
      layout: 'stage',
      stage: { dockStyle: 'windows', windowPlatform: 'windows' },
      code: dockSource,
      render: () => <DockWorkspaceDemo />,
    },
  ],
  api: [
    {
      component: 'DockWorkspace',
      props: [
        {
          name: 'label / items',
          type: 'string / readonly DockWorkspaceItem[]',
          description: '条目含 id、label、app、windows、running、disabled。',
        },
        {
          name: 'order / defaultOrder / onOrderChange',
          type: 'readonly string[] / … / (ids) => void',
          description: '应用 id 顺序；窗口顺序由各 windows 数组决定。',
        },
        {
          name: 'onLaunch / onActivateWindow',
          type: '(app) => void / (window, app) => void',
          description: '宿主执行启动、恢复与激活。',
        },
        {
          name: 'currentWindowId / disabled / hidden',
          type: 'string / boolean / boolean',
          description: '当前窗口、禁用操作、隐藏整个应用栏工作区。',
        },
        {
          name: 'labels / …section 属性',
          type: 'Partial<DockWorkspaceLabels> / ComponentProps<section>',
          description: '默认文案和容器属性。',
        },
      ],
    },
  ],
  a11y: [
    '应用具名并支持 Enter / Space；预览有 dialog 名称，沿用公共锚点层的焦点进入、Esc 关闭及焦点返回。',
    '窗口预览不可交互，激活按钮支持方向键和 Home / End；排序区保留 SortableList 的键盘手柄和位置播报。',
  ],
};
