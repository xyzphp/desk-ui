import { Grid, Lead, Panel, StatCard, Title, Workspace } from '@xyzos/desk-ui';
import { AccountListDemo } from '../components/AccountListDemo';

export interface OverviewContentProps { componentCount: number; pageCount: number; categoryCount: number }

export function OverviewZh({ componentCount, pageCount, categoryCount }: OverviewContentProps) {
  return (
    <div className="docs-content">
      <header className="docs-stack">
        <Title>组件库概览</Title>
        <Lead>
          把浏览器桌面的壳层（窗口、Dock、菜单栏等）和后台应用里反复出现的界面约定封装成一套 React 组件。
          本站本身就是组件库搭成的另一个桌面：壁纸、菜单栏、桌面图标、Dock、窗口、控制中心、右键菜单都来自 @xyzos/desk-ui。
          桌面上每个图标是一个组件分类，按住可以移动，双击（或点击 Dock）打开对应窗口。
        </Lead>
        <p className="docs-demo-note">
          顶部模式栏可以在桌面与后台之间切换，已打开的文档窗口会保留位置和页面。打开桌面系统分类可以演示窗口最大化、分屏、全屏、标题栏刷新与 Dock 动效。
        </p>
      </header>

      <Grid columns={3}>
        <StatCard label="组件总数" value={componentCount} icon="component" description="按独立组件文档入口统计" />
        <StatCard label="文档总数" value={pageCount} icon="book-open" description="包含指南与 LLMs 文档" />
        <StatCard label="组件分类" value={categoryCount} icon="layers" />
      </Grid>

      <h2 className="docs-section-title">用库组件拼出的管理页</h2>
      <Panel flush>
        <div className="docs-demo-head">
          <h3 className="docs-demo-title">账号管理（示例）</h3>
          <p className="docs-demo-note">可搜索、新增账号，编辑名称和角色。修改只保存在当前示例中。</p>
        </div>
        <div className="docs-preview docs-preview--frame">
          <Workspace className="docs-frame"><AccountListDemo editable /></Workspace>
        </div>
      </Panel>

      <h2 className="docs-section-title">现在可用的组件</h2>
      <Panel>
        <ul className="docs-list">
          <li><strong>基础</strong>：Icon、Button / IconButton、Text、Link、Divider、Avatar / AvatarGroup、Badge、Progress、Skeleton、
            Workspace、Scrollable、CopyButton、CodeBlock、ConfigProvider、Chip、Kbd，均有独立文档入口。</li>
          <li><strong>桌面系统</strong>：Desktop、MenuBar、Dock、AppIcon（统一纯图形与桌面入口，支持内部尺寸和笔画）、Window、WindowTitlebar、
            DesktopCard / DesktopNote / ClockCard、Popover / MenuItem、DropdownMenu、ContextMenu、Notification、
            SystemDialog / ConfirmDialog / PromptDialog / AlertDialog、外观选择器（壁纸可接入宿主缩略图），
            以及管理后台外框 AdminLayout / AdminHeader / AdminSidebar / PageTabs。</li>
          <li><strong>桌面内容</strong>：LockScreen、CommandPalette、Launchpad、NotificationCenter、WindowSwitcher，
            提供验证入口、命令搜索、应用启动、通知历史和窗口切换视图，实际会话与窗口由宿主管理。</li>
          <li><strong>桌面交互</strong>：GroupedDesktopGrid 组合网格、框选和应用组。DesktopPager 与 DesktopFolder 支持手机、平板分页及组内排序。DockWorkspace 和 WidgetLayout 可用于独立布局。</li>
          <li><strong>表单</strong>：Field、Input、InputNumber、PasswordInput、CopyField、Radio / RadioGroup、Textarea、Select / Combobox / MultiSelect、
            Range / RangeSlider、OTPInput、Rating、
            DatePicker / TimePicker / DateTimePicker、DateRangePicker / TimeRangePicker / NumberRangePicker、Checkbox / CheckboxGroup、
            Switch、ColorPicker、FormSection / FormActions、FieldAddon、InputGroup、UploadZone、MessageComposer。</li>
          <li><strong>AI 工具</strong>：AIToolbar、AIReferenceList、AIResultPanel，提供选择、生成状态与结果预览，业务请求由宿主处理。</li>
          <li><strong>反馈</strong>：Tag、HelpTip / Tooltip、Notice、ToastProvider / useToast、AnchorPopover、Popconfirm、Coachmark / Tour、
            EmptyState、Result、Spinner / LoadingOverlay。</li>
          <li><strong>布局</strong>：Panel、Toolbar、SplitLayout / ResizableSplit、ResizeHandle、Sidebar、SearchField、List、PropertySheet、
            DocumentPane、Disclosure、DetailLayout / DetailSection、AppLayout / NavSidebar、Breadcrumb、Stack / Inline / Grid。</li>
          <li><strong>数据</strong>：Table、Pagination、Tabs、Stepper、Calendar / MonthCalendar、Tree、PermissionTree、SelectionTree、
            Statistic / StatCard、Timeline、AppCard / AppCardGrid；文件大小展示复用 formatBytes。</li>
          <li><strong>内容预览</strong>：ImagePreview，支持多图切换、加载失败重试与关闭后焦点返回；ImageGallery 提供缩略图条并复用它放大。</li>
          <li><strong>通用模态</strong>：Modal 与四边 Drawer 共用内容 / 动作和原生模态层，SystemDialog 等确认特例复用同一底层。</li>
          <li><strong>标签输入</strong>：TagInput 支持确认、移除、粘贴校验、原生表单和可恢复草稿。</li>
          <li><strong>内容处理</strong>：MarkdownVisualEditor 支持可视化编辑，MarkdownEditor 支持源码编辑和历史记录。ImageCropper 提供本地裁剪与导出，SortableList 支持拖动与键盘排序。</li>
        </ul>
      </Panel>
    </div>
  );
}
