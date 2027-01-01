import { Grid, Lead, Panel, StatCard, Title, Workspace } from '@xyzos/desk-ui';
import { AccountListDemo } from '../components/AccountListDemo';
import type { OverviewContentProps } from './Overview.zh-CN';

export function OverviewEn({ componentCount, pageCount, categoryCount }: OverviewContentProps) {
  return (
    <div className="docs-content">
      <header className="docs-stack">
        <Title>Component library overview</Title>
        <Lead>
          This library wraps the shell of a browser desktop (windows, Dock, menu bar, and more) and the UI conventions that
          recur across admin apps into a set of React components. The docs site itself is another desktop built from the library: wallpaper, menu bar,
          desktop icons, Dock, windows, Control Center, and context menus all come from @xyzos/desk-ui. Each desktop icon is a
          component category; hold to move it, double-click (or use the Dock) to open its window.
        </Lead>
        <p className="docs-demo-note">
          Use the mode switcher to move between Desktop and Admin without losing open document windows. Open Desktop system to try maximize, tiling, full screen, title-bar refresh, and Dock motion.
        </p>
      </header>

      <Grid columns={3}>
        <StatCard label="Components" value={componentCount} icon="component" description="By standalone doc entries" />
        <StatCard label="Docs" value={pageCount} icon="book-open" description="Including guides and LLMs docs" />
        <StatCard label="Categories" value={categoryCount} icon="layers" />
      </Grid>

      <h2 className="docs-section-title">An admin page built from library components</h2>
      <Panel flush>
        <div className="docs-demo-head">
          <h3 className="docs-demo-title">Account management (sample)</h3>
          <p className="docs-demo-note">Search or add accounts and edit names and roles. Changes last only for this example.</p>
        </div>
        <div className="docs-preview docs-preview--frame">
          <Workspace className="docs-frame"><AccountListDemo editable /></Workspace>
        </div>
      </Panel>

      <h2 className="docs-section-title">Components available now</h2>
      <Panel>
        <ul className="docs-list">
          <li><strong>Foundation</strong>: Icon, Button / IconButton, Text, Link, Divider, Avatar / AvatarGroup, Badge, Progress, Skeleton,
            Workspace, Scrollable, CopyButton, CodeBlock, ConfigProvider, Chip, Kbd — each with its own doc entry.</li>
          <li><strong>Desktop system</strong>: Desktop, MenuBar, Dock, AppIcon (one graphic and desktop entry with inner sizing and strokes), Window, WindowTitlebar,
            DesktopCard / DesktopNote / ClockCard, Popover / MenuItem, DropdownMenu, ContextMenu, Notification,
            SystemDialog / ConfirmDialog / PromptDialog / AlertDialog, appearance pickers with host-provided wallpaper thumbnails,
            and the admin frame AdminLayout / AdminHeader / AdminSidebar / PageTabs.</li>
          <li><strong>Desktop content</strong>: LockScreen, CommandPalette, Launchpad, NotificationCenter, WindowSwitcher —
            sign-in entry, command search, app launching, notification history, and window switching; real sessions and windows stay host-managed.</li>
          <li><strong>Desktop interaction</strong> — GroupedDesktopGrid combines grid placement, selection and folders. DesktopPager and DesktopFolder support paging and folder ordering on phones and tablets. DockWorkspace and WidgetLayout support standalone layouts.</li>
          <li><strong>Forms</strong>: Field, Input, InputNumber, PasswordInput, CopyField, Radio / RadioGroup, Textarea, Select / Combobox / MultiSelect,
            Range / RangeSlider, OTPInput, Rating,
            DatePicker / TimePicker / DateTimePicker, DateRangePicker / TimeRangePicker / NumberRangePicker, Checkbox / CheckboxGroup,
            Switch, ColorPicker, FormSection / FormActions, FieldAddon, InputGroup, UploadZone, MessageComposer.</li>
          <li><strong>AI tools</strong>: AIToolbar, AIReferenceList, AIResultPanel cover selection, generation states, and result previews; business requests stay in the host.</li>
          <li><strong>Feedback</strong>: Tag, HelpTip / Tooltip, Notice, ToastProvider / useToast, AnchorPopover, Popconfirm, Coachmark / Tour,
            EmptyState, Result, Spinner / LoadingOverlay.</li>
          <li><strong>Layout</strong>: Panel, Toolbar, SplitLayout / ResizableSplit, ResizeHandle, Sidebar, SearchField, List, PropertySheet,
            DocumentPane, Disclosure, DetailLayout / DetailSection, AppLayout / NavSidebar, Breadcrumb, Stack / Inline / Grid.</li>
          <li><strong>Data</strong>: Table, Pagination, Tabs, Stepper, Calendar / MonthCalendar, Tree, PermissionTree, SelectionTree,
            Statistic / StatCard, Timeline, AppCard / AppCardGrid; file sizes reuse formatBytes.</li>
          <li><strong>Content preview</strong>: ImagePreview with multi-image switching, retry on load failure, and focus restoration on close; ImageGallery adds a thumbnail strip that opens it.</li>
          <li><strong>Shared modals</strong>: Modal and the four-side Drawer share content / actions and the native modal layer; SystemDialog-style confirmations reuse the same base.</li>
          <li><strong>Tag input</strong>: TagInput supports confirm, remove, paste validation, native forms, and recoverable drafts.</li>
          <li><strong>Content tools</strong> — MarkdownVisualEditor provides visual editing. MarkdownEditor supports source editing and history. ImageCropper handles local cropping and export. SortableList supports dragging and keyboard ordering.</li>
        </ul>
      </Panel>
    </div>
  );
}
