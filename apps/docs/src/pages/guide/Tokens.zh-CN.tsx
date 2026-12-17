import { Lead, Panel, Table, Tag, Title, type TableColumn } from '@xyzos/desk-ui';

interface Swatch {
  token: string;
  label: string;
  note: string;
}

const colors: Swatch[] = [
  {
    token: '--ds-wallpaper-scrim-color',
    label: '壁纸蒙版基础颜色',
    note: '深灰基色。Desktop.wallpaperDim 接收 0–100 的百分比，wallpaperScrim(opacity, dark) 生成蒙版令牌；镜像页实时接收颜色和蒙版令牌',
  },
  {
    token: '--ds-wallpaper-contrast-scrim / --ds-wallpaper-contrast-bg',
    label: '增强工作区对比度',
    note: 'Desktop.wallpaperContrast 为 enhanced 时使用。浅色采用 10% 壁纸蒙版与 48% 灰色面板，镜像页面独立启用',
  },
  {
    token: '--ds-wallpaper-scrim',
    label: '壁纸蒙版',
    note: '浅色默认叠加 18% 深灰蒙版，enhanced 模式使用 10%。覆盖全部壁纸图层，位于界面内容下方，暗色取透明值',
  },
  {
    token: '--ds-segment-selected-bg / --ds-segment-selected-text',
    label: '分段选中底色与文字',
    note: '暗色使用 24% 强调色混合底色与主题文字，浅色使用面板底色与强调色文字',
  },
  {
    token: '--ds-segment-selected-border / --ds-segment-selected-ring',
    label: '分段选中轮廓',
    note: '边框与内侧细轮廓，紧凑设置样式同样可见，强制颜色使用系统高亮',
  },
  {
    token: '--ds-frosted-overlay-bg / --ds-frosted-overlay-filter',
    label: '轻毛玻璃表面',
    note: '毛玻璃卡片、工具条与壁纸表单共用 10% 白色底色和 20px 模糊。enhanced 模式的浅色面板采用 48% 深灰底色',
  },
  {
    token: '--ds-frosted-overlay-text / --ds-frosted-overlay-text-2',
    label: '轻毛玻璃文字',
    note: '主文字为白色，次要文字默认 88% 白色，enhanced 模式的浅色次要文字为 96% 白色，字形配暗色阴影',
  },
  {
    token: '--ds-frosted-overlay-field-bg / --ds-frosted-overlay-rim',
    label: '轻毛玻璃控件与高光',
    note: '输入底色按当前主题混入 82%，边缘高光向下渐隐，系统高可读性偏好下回退实色与主题文字',
  },
  {
    token: '--ds-theme-text / --ds-theme-text-2',
    label: '主题表面文字',
    note: '实色按钮、输入、面板和纸张的前景，皮肤文字色同步到这两个令牌',
  },
  {
    token: '--ds-clear-glass-bg',
    label: '通透玻璃底板',
    note: '暗色主题中卡片、登录与系统栏的薄透表面，采用 12% 深色底色，浅色主题回退毛玻璃',
  },
  {
    token: '--ds-clear-glass-text-shadow',
    label: '通透玻璃文字阴影',
    note: '暗色玻璃的白色文字使用轻微暗色阴影，辅助对比度设置下关闭',
  },
  {
    token: '--ds-clear-glass-bg-strong',
    label: '通透玻璃浮层',
    note: '文字浮层使用 80% 主题底色，前景采用主题文字色',
  },
  {
    token: '--ds-clear-glass-card',
    label: '通透玻璃内层卡片',
    note: '较厚内容衬底使用 18% 主题底色，嵌套桌面布局使用卡片 chip 令牌',
  },
  {
    token: '--ds-clear-glass-field-bg',
    label: '通透玻璃输入衬底',
    note: '暗色通透玻璃的登录输入框使用局部 72% 深色衬底',
  },
  {
    token: '--ds-clear-glass-bg-soft',
    label: '通透玻璃轻量底板',
    note: '嵌套分组与轻量控制区的底色',
  },
  {
    token: '--ds-clear-glass-text',
    label: '通透玻璃文字',
    note: '壁纸表面的固定白色文字，次级文字 text-2 使用浅灰色',
  },
  {
    token: '--ds-clear-glass-border',
    label: '通透玻璃边框',
    note: '12% 白色细轮廓，悬停 border-hover 使用 22% 白色',
  },
  {
    token: '--ds-clear-glass-rim',
    label: '通透玻璃边缘反光',
    note: '轻微方向性反光，light 和 sheen 分别控制局部光点与静止反光',
  },
  {
    token: '--ds-clear-glass-veil-bg',
    label: '通透玻璃锁屏遮罩',
    note: '单层轻渐变，减少透明度时使用实色',
  },
  { token: '--ds-on-accent', label: '强调背景文字', note: '主按钮、步骤和当日日期的统一前景' },
  { token: '--ds-desktop-foreground', label: '桌面图标文字', note: '壁纸上的固定前景，独立于图形亮度' },
  { token: '--ds-icon-image-bg', label: '图片图标底板', note: '图片图标默认透明衬底，可按需指定颜色；透明模式不使用' },
  { token: '--ds-shade', label: '加深混合色', note: '主按钮悬停时的固定混合色；半透明黑用 color-mix 调透明度' },
  { token: '--ds-highlight', label: '高光混合色', note: '与 --ds-shade 成对，用于高光描边与深色衬底上的半透明白' },
  { token: '--ds-glass-ink', label: '玻璃深色衬底', note: '锁屏与玻璃面板的输入框、账号卡片、遮罩渐变' },
  { token: '--ds-glass-ink-soft', label: '玻璃深色衬底（浅）', note: '与 --ds-glass-ink 配对的渐变终点' },
  { token: '--ds-window-close', label: 'macOS 关闭', note: '平台固定红色' },
  { token: '--ds-window-minimize', label: 'macOS 最小化', note: '平台固定黄色' },
  { token: '--ds-window-maximize', label: 'macOS 最大化', note: '平台固定绿色' },
  { token: '--ds-window-close-hover', label: 'Windows 关闭悬停', note: '平台固定危险背景' },
  { token: '--ds-theme-swatch-light', label: '浅色主题预览', note: '主题选择器的静态预览' },
  { token: '--ds-theme-swatch-dark', label: '深色主题预览', note: '主题选择器的静态预览' },
  { token: '--ds-theme-swatch-auto', label: '自动主题预览', note: '明暗分割的静态预览' },
  { token: '--ds-wallpaper-sequoia', label: '红杉壁纸托底', note: '默认松青暖铜抽象渐变壁纸的配套托底' },
  { token: '--ds-wallpaper-sonoma', label: '索诺玛壁纸托底', note: '晴蓝金珀抽象渐变壁纸的配套托底' },
  { token: '--ds-wallpaper-aurora', label: '极光壁纸托底', note: '冰青紫曜抽象渐变壁纸的配套托底' },
  { token: '--ds-wallpaper-dusk', label: '暮色壁纸托底', note: '暮靛柔玫抽象渐变壁纸的配套托底' },
  { token: '--accent', label: '强调色', note: '主操作、选中、焦点' },
  { token: '--ds-accent-blue', label: '预设蓝色', note: '原站强调色预设，也是 --accent 的默认值' },
  { token: '--ds-accent-purple', label: '预设紫色', note: '桌面控制中心强调色' },
  { token: '--ds-accent-pink', label: '预设粉色', note: '桌面控制中心强调色' },
  { token: '--ds-accent-orange', label: '预设橙色', note: '桌面控制中心强调色' },
  { token: '--ds-accent-green', label: '预设绿色', note: '桌面控制中心强调色' },
  { token: '--ds-accent-cyan', label: '预设青色', note: '桌面控制中心强调色' },
  { token: '--ds-accent-gray', label: '预设灰色', note: '桌面控制中心强调色' },
  { token: '--bg-panel', label: '面板底色', note: '输入框、面板、表格行' },
  { token: '--bg-win', label: '窗口底色', note: '页面背景、表头、侧栏' },
  { token: '--hover', label: '悬停底色', note: '列表项、按钮悬停' },
  { token: '--border', label: '边框', note: '分隔线与控件边框' },
  { token: '--text', label: '正文', note: '标题与正文' },
  { token: '--text-2', label: '次级文字', note: '说明、占位、表头' },
  { token: '--ds-success', label: '成功', note: 'Tag / Notice 的 success' },
  { token: '--ds-chart-blue', label: '图表蓝色', note: '图表固定蓝色配色' },
  { token: '--ds-chart-green', label: '图表绿色', note: '图表固定绿色配色' },
  { token: '--ds-workflow-complete', label: '流程完成', note: '沿用 todo.css 的完成状态标记和子任务进度条颜色' },
  { token: '--ds-warning', label: '警告', note: 'Tag / Notice 的 warning' },
  { token: '--ds-danger', label: '危险', note: 'Tag / Notice 的 danger、删除' },
  { token: '--ds-file-icon', label: '文件图标灰', note: '文件集合与文件管理的文件图标色' },
  { token: '--ds-file-folder', label: '文件夹蓝', note: '文件集合与文件管理的文件夹色' },
  { token: '--ds-danger-soft', label: '危险（柔和）', note: '文件管理的删除 / 失败提示文字' },
  { token: '--ds-danger-bright', label: '危险（亮）', note: '账号页的危险边框与文字' },
  { token: '--ds-danger-text', label: '危险文字', note: '账号页失败提示的深红文字' },
  { token: '--ds-success-text', label: '成功文字', note: '账号页成功提示的深绿文字' },
  { token: '--ds-tone-blue', label: '状态蓝', note: '文件管理的类型标签底色 / 边框' },
  { token: '--ds-tone-blue-text', label: '状态蓝文字', note: '文件管理的类型标签文字（浅色主题）' },
  { token: '--ds-tone-blue-light', label: '状态蓝文字（浅）', note: '文件管理的类型标签文字（深色主题）' },
  { token: '--ds-tone-green', label: '状态绿', note: '文件管理的类型标签底色 / 边框' },
  { token: '--ds-tone-green-text', label: '状态绿文字', note: '文件管理的类型标签文字（浅色主题）' },
  { token: '--ds-tone-green-light', label: '状态绿文字（浅）', note: '文件管理的类型标签文字（深色主题）' },
  { token: '--ds-tone-red', label: '状态红', note: '文件管理的失败标签' },
  { token: '--ds-tone-amber', label: '提醒橙', note: '待办项目的到期提醒底色' },
  { token: '--ds-tone-amber-text', label: '提醒橙文字', note: '待办项目的到期提醒文字' },
  { token: '--ds-tone-amber-text-soft', label: '提醒橙文字（淡）', note: '待办项目的到期提醒次级文字' },
  { token: '--ds-tone-gray', label: '中性灰点', note: '待办任务无次级文字令牌时的回退灰' },
  { token: '--ds-checker-dark', label: '棋盘格深', note: '图片预览透明背景棋盘格' },
  { token: '--ds-checker-darker', label: '预览底色', note: '图片预览暗色底' },
  { token: '--ds-switch-thumb', label: '开关滑块', note: '沿用原生设置开关的白色滑块' },
  { token: '--ds-preview-bg', label: '图片预览衬底', note: '沿用文件预览的深色半透明背景' },
  { token: '--ds-preview-text', label: '图片预览文字', note: '预览工具栏、按钮和状态使用白色前景' },
  { token: '--ds-crop-grid', label: '裁剪辅助网格', note: '沿用原生封面裁剪的 20% 白色辅助线，衬底继续使用预览令牌' },
  { token: '--ds-dialog-overlay', label: '确认弹窗遮罩', note: '沿用原系统 18% 黑色遮罩' },
  { token: '--ds-dialog-danger', label: '确认弹窗危险动作', note: '沿用原系统确认按钮红色' },
  { token: '--ds-dialog-on-action', label: '确认弹窗按钮文字', note: '主操作与危险操作的白色前景' },
  { token: '--ds-selection-bg', label: '柔和选中背景', note: '选择器、模型选项、AI 动作与参考卡片共用' },
  { token: '--ds-selection-border', label: '选中边框', note: '强调色与中性边框混合，hover 保留选中语义' },
  { token: '--ds-input-border-hover', label: '输入悬停边框', note: '中性色，保持细边框' },
  { token: '--ds-input-border-focus', label: '输入聚焦边框', note: '中性色，避免粗蓝框' },
  { token: '--ds-note-yellow', label: '黄色便签', note: '原系统便签纸张色，深浅主题分别维护' },
  { token: '--ds-note-blue', label: '蓝色便签', note: '纸张与颜色选项共用' },
  { token: '--ds-note-green', label: '绿色便签', note: '纸张与颜色选项共用' },
  { token: '--ds-note-pink', label: '粉色便签', note: '纸张与颜色选项共用' },
  { token: '--ds-note-white', label: '白色便签', note: '主题下的中性纸张色' },
  {
    token: '--ds-liquid-glass-bg',
    label: '液态玻璃底色',
    note: '卡片、导航树、分组、看板列与菜单栏 / Dock / 任务栏 / 模式栏的高透纯色玻璃底',
  },
  {
    token: '--ds-liquid-glass-bg-strong',
    label: '液态玻璃常规底色',
    note: '开始菜单、弹出面板、右键菜单、浮动通知、锁屏倒计时、Dock 排序面板及收藏/筛选栏的文字承载底色',
  },
  {
    token: '--ds-liquid-glass-card',
    label: '液态玻璃内卡底色',
    note: '导航书签卡、任务卡片与登录页输入框 / 激活页签等内层玻璃卡面',
  },
  {
    token: '--ds-liquid-glass-bg-soft',
    label: '液态玻璃柔和底色',
    note: '嵌套分组、开始菜单底栏与添加触发区的轻透玻璃底',
  },
  { token: '--ds-liquid-glass-track-bg', label: '液态玻璃分段底槽', note: '控制中心等弹层内分段选择器的内凹对比底槽' },
  {
    token: '--ds-liquid-glass-chip-bg',
    label: '液态玻璃胶囊底色',
    note: '顶栏按钮、开始菜单搜索栏、导航/控制中心胶囊、内联通知卡与悬停态底色',
  },
  {
    token: '--ds-liquid-glass-chip-border',
    label: '液态玻璃胶囊细边',
    note: '卡片头部按钮、胶囊与表盘等次级控件的柔和玻璃描边',
  },
  {
    token: '--ds-liquid-glass-active-bg',
    label: '液态玻璃选中胶囊底色',
    note: '控制中心分段选中项与当前主题卡的高对比高亮玻璃胶囊',
  },
  {
    token: '--ds-liquid-glass-text',
    label: '液态玻璃主文字',
    note: '暗色主题中的卡片、登录区与系统栏使用白色，文字密集浮层使用主题前景',
  },
  {
    token: '--ds-liquid-glass-text-2',
    label: '液态玻璃次级文字',
    note: '壁纸表面使用固定浅灰色，实色控件与纸张使用主题前景',
  },
  {
    token: '--ds-liquid-glass-text-shadow',
    label: '液态玻璃文字阴影',
    note: '白色文字配轻微暗色阴影，辅助对比度设置下关闭',
  },
  {
    token: '--ds-liquid-glass-active-text',
    label: '液态玻璃选中文字',
    note: '选中胶囊使用当前主题前景色，强制颜色下跟随系统高亮文字',
  },
  { token: '--ds-liquid-glass-border', label: '液态玻璃高光边框', note: '玻璃轮廓的轻透边缘描边' },
  { token: '--ds-liquid-glass-border-hover', label: '液态玻璃悬停边框', note: '卡片悬停时柔和增强的高光描边' },
  { token: '--ds-liquid-glass-rim', label: '液态玻璃高光环', note: '145° 方向性反光，使用 1px 镂空边缘呈现玻璃厚度' },
  {
    token: '--ds-liquid-glass-light',
    label: '液态玻璃局部光点',
    note: '暗色玻璃卡片边缘跟随鼠标的高光颜色',
  },
  {
    token: '--ds-liquid-glass-sheen',
    label: '液态玻璃表面反光',
    note: '系统栏、Dock 与文字浮层的静止顶缘反光，壳层通过 --ds-shell-glass-sheen 继承',
  },
  {
    token: '--ds-liquid-glass-veil-bg',
    label: '液态玻璃锁屏遮罩',
    note: '固定浅色前景下的单层压暗渐变，减少透明度时切换实色',
  },
  {
    token: '--ds-liquid-glass-lock-bg',
    label: '液态玻璃锁屏卡片',
    note: '默认 card 布局的账号区底色，fullscreen 布局使用整屏遮罩',
  },
];

interface Metric {
  token: string;
  value: string;
  use: string;
}

const metrics: Metric[] = [
  { token: '--ds-space-none', value: '0px', use: '无间距' },
  { token: '--ds-space-xs', value: '4px', use: '紧凑间距' },
  { token: '--ds-space-sm', value: '8px', use: '操作组间距' },
  { token: '--ds-space-md', value: '12px', use: '默认布局间距' },
  { token: '--ds-space-lg', value: '16px', use: '字段与内容分组' },
  { token: '--ds-space-xl', value: '24px', use: '大分组间距' },
  { token: '--ds-space-xxl', value: '32px', use: '宽松布局间距' },
  { token: '--ds-resize-hit-size', value: '8px', use: '分栏调整手柄的命中尺寸' },
  { token: '--ds-statistic-value-size', value: '28px', use: '统计主数值字号' },
  { token: '--ds-drawer-sm', value: '320px', use: '小型抽屉尺寸' },
  { token: '--ds-drawer-md', value: '420px', use: '默认抽屉尺寸' },
  { token: '--ds-drawer-lg', value: '640px', use: '大型抽屉尺寸' },
  { token: '--ds-control-md', value: '32px', use: '默认按钮高度' },
  { token: '--ds-control-sm', value: '28px', use: '小按钮、图标按钮' },
  { token: '--ds-field-height', value: '34px', use: '输入框、下拉框最小高度' },
  { token: '--ds-radius-scale', value: '1', use: '圆角比例；皮肤改写，所有像素圆角乘以它' },
  { token: '--ds-shadow-strength', value: '1', use: '投影强度比例；皮肤改写，外投影的透明度乘以它' },
  { token: '--ds-radius-xs', value: '4px × 圆角比例', use: '标签、勾选框圆角' },
  { token: '--ds-radius-sm', value: '7px × 圆角比例', use: '按钮、输入框圆角' },
  { token: '--ds-radius-md', value: '9px × 圆角比例', use: '面板、列表项圆角' },
  { token: '--ds-radius-lg', value: '同 --radius（12px × 圆角比例）', use: '窗口与卡片圆角' },
  { token: '--ds-radius-xl', value: '16px × 圆角比例', use: '弹窗、通知、大卡片圆角' },
  { token: '--ds-radius-xxl', value: '20px × 圆角比例', use: '程序坞、登录卡片等大面板圆角' },
  { token: '--ds-switch-width', value: '32px', use: '设置开关轨道宽度' },
  { token: '--ds-switch-height', value: '20px', use: '设置开关轨道高度' },
  { token: '--ds-switch-thumb-size', value: '16px', use: '设置开关滑块尺寸' },
  { token: '--ds-switch-thumb-shadow', value: '0 1px 2px rgba(0, 0, 0, .18)', use: '原生设置开关的滑块投影' },
  { token: '--ds-range-track-height', value: '6px', use: '画质、缩放滑条轨道高度' },
  { token: '--ds-range-thumb-size', value: '18px', use: '滑条滑块外部尺寸' },
  { token: '--ds-picker-shadow', value: '两层中性轻投影', use: '日期 / 时间面板与模型菜单；随深浅主题变化' },
  {
    token: '--ds-widget-shadow',
    value: '0 8px 26px rgba(0, 0, 0, .16) 与内侧高光',
    use: '纸张与主题面板沿用的基础投影，轻毛玻璃卡片使用 --ds-frosted-overlay-shadow',
  },
  {
    token: '--ds-liquid-glass-filter',
    value: 'blur(10px) saturate(110%) brightness(.96)',
    use: '暗色主题下壁纸上的卡片、系统栏、导航与看板的薄透材质',
  },
  {
    token: '--ds-clear-glass-filter / -strong / -soft / -veil-filter',
    value: 'blur(6px) / blur(14px) / blur(3px) / blur(1px)',
    use: '依次用于主表面、文字浮层、轻量控制区与全屏锁屏。通过 --ds-shell-glass-* 和 --ds-lock-* 映射，减少透明度或增加对比度时关闭滤镜',
  },
  {
    token: '--ds-liquid-glass-filter-strong',
    value: 'blur(22px) saturate(110%)',
    use: '文字密集的菜单、控制中心、日历、通知与 Dock 排序面板，通过 --ds-shell-glass-backdrop-strong 继承',
  },
  {
    token: '--ds-liquid-glass-filter-soft',
    value: 'blur(4px) saturate(120%)',
    use: '搜索框、收藏栏、工具提示与轻量控制表面。嵌套内容使用轻量底色，避免多次背景模糊',
  },
  {
    token: '--ds-liquid-glass-veil-filter',
    value: 'blur(3px) saturate(125%)',
    use: '锁屏单层柔化。Desktop 通过 --ds-lock-fullscreen-bg / --ds-lock-fullscreen-backdrop 映射全屏遮罩',
  },
  {
    token: '--ds-liquid-glass-shadow',
    value: '紧凑外阴影 + 方向性内侧反光',
    use: '液态玻璃主表面与浮层的立体投影，顶部、底部与两侧使用不同强度的内侧反光',
  },
  {
    token: '--ds-liquid-glass-shadow-sm',
    value: '轻外阴影 + 上下边缘反光',
    use: '液态玻璃搜索框、常用收藏、开始菜单输入栏、Dock 提示泡与内部卡片的轻量高光投影',
  },
  {
    token: '--ds-drag-shadow',
    value: '0 16px 32px rgba(0, 0, 0, .25)',
    use: '沿用 todo.css 的拖动卡片与流程列预览投影',
  },
  {
    token: '--ds-app-icon-brightness',
    value: '1',
    use: '图形与桌面模式默认原色 100%，与原站一致；标签、焦点与选中态保持独立',
  },
  {
    token: '字号',
    value: '12 / 13 / 14 / 28px',
    use: '标签、按钮与表格 12；输入和正文 13；标题 14；页面标题 28。任何可见文字不低于 12px',
  },
];

const metricColumns: TableColumn<Metric>[] = [
  { key: 'token', header: '令牌', width: '26%', render: (m) => <code className="docs-code-inline">{m.token}</code> },
  { key: 'value', header: '取值', width: '24%' },
  { key: 'use', header: '用途' },
];

export function TokensZh() {
  return (
    <div className="docs-content">
      <header className="docs-stack">
        <Title>设计令牌</Title>
        <Lead>
          令牌集中定义颜色、圆角、间距、字号与阴影，所有组件共用同一份主题。点击菜单栏的主题按钮，或在控制中心切换浅色 /
          深色，色块会随之变化。
        </Lead>
      </header>

      <h2 className="docs-section-title">颜色</h2>
      <div className="docs-grid">
        {colors.map((c) => (
          <div key={c.token} className="docs-swatch">
            <div className="docs-swatch-color" style={{ background: `var(${c.token})` }} />
            <strong>{c.label}</strong>
            <span>
              <code className="docs-code-inline">{c.token}</code>
            </span>
            <span>{c.note}</span>
          </div>
        ))}
      </div>

      <h2 className="docs-section-title">尺寸、圆角与字号</h2>
      <Panel flush>
        <Table wrap caption="尺寸令牌" columns={metricColumns} rows={metrics} rowKey={(m) => m.token} />
      </Panel>

      <h2 className="docs-section-title">焦点与主题</h2>
      <Panel>
        <ul className="docs-list">
          <li>按钮与导航保留独立的键盘焦点提示；复选框和开关只标出控件本身，不框住整行文字。</li>
          <li>
            文本输入、搜索、消息输入和下拉只保留一层中性细边框，不叠加原生黑框、内缩描边或聚焦投影；复合控件的焦点由外框表达。
          </li>
          <li>选中底色、选中边框和菜单投影在主题边界重新计算，嵌套深浅色不会沿用外层底色。</li>
          <li>
            减少透明度、增加对比度或缺少背景滤镜时，玻璃外层、内卡片和输入采用协调的主题底色与文字。减少动态效果时使用静止高光。
          </li>
          <li>
            Windows 可按 Win+U，在辅助功能的视觉效果中调整透明效果与动画效果。宿主可通过
            <code className="docs-code-inline">useVisualEffectsPreferences()</code> 读取状态并提供按需帮助。
          </li>
          <li>
            主题通过根元素的 <code className="docs-code-inline">data-theme="light | dark"</code> 切换；缺省为浅色。
          </li>
          <li>
            所有规则位于 <code className="docs-code-inline">@layer ds</code>，与原生页面共存时的优先级见
            <Tag tone="muted">使用约定</Tag>。
          </li>
        </ul>
      </Panel>
    </div>
  );
}
