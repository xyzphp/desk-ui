import { useState } from 'react';
import {
  AccentPicker,
  Button, Input,
  SettingsLayout, List, ListItem, SplitLayout, Sidebar, useSettingsDetail, useDesktop,
  AppLayout,
  AppMain,
  Badge,
  BootAnimationMark,
  BootAnimationPicker,
  Calendar,
  Desktop,
  DocumentPane,
  Lead,
  NavGroupLabel,
  NavItem,
  NavSidebar,
  Panel,
  SegmentedControl,
  Spinner,
  Stack,
  Switch,
  Text,
  ThemePicker,
  Title,
  WallpaperPicker,
  type BootAnimationName,
  type ThemeChoice,
  type WallpaperName,
} from '@xyzos/desk-ui';
import type { ComponentDoc } from '../../blocks/types';
import {
  EditableSettingsRowDemo, GroupedSettingsRowDemo, RainWallpaperDemo, SettingsRowDemo, WallpaperSettingsDemo,
} from './SettingsRowDemo';
import settingsSource from './SettingsRowDemo.tsx?raw';
import { LockSettingsDemo } from './LockSettingsDemo';
import lockSettingsSource from './LockSettingsDemo.tsx?raw';
import { AquariumWallpaperDemo } from './AquariumWallpaperDemo';
import aquariumSource from './AquariumWallpaperDemo.tsx?raw';

const stillPoster = new URL('../../assets/preview-lake.svg?no-inline', import.meta.url).pathname;

const accents = [
  { value: '#0a84ff', label: '蓝色' },
  { value: '#bf5af2', label: '紫色' },
  { value: '#ff375f', label: '粉色' },
  { value: '#ff9f0a', label: '橙色' },
  { value: '#30d158', label: '绿色' },
];

function DirectoryDemo({ roles, apps }: { roles: boolean; apps: boolean }) {
  const openDetail = useSettingsDetail();
  const names = apps ? ['本地应用', '商店应用'] : roles ? ['编辑', '访客'] : ['Alex', 'Robin'];
  const [index, setIndex] = useState(0);
  return (
    <SplitLayout data-settings-split="" sidebar={
      <Sidebar title={apps ? '应用管理' : roles ? '角色管理' : '账号管理'}>
        <List>{names.map((name, i) => (
          <ListItem key={name} title={name} icon={apps ? 'package' : roles ? 'contact-round' : 'user-round'} selected={index === i}
            onSelect={() => { setIndex(i); openDetail(name); }} />
        ))}</List>
      </Sidebar>
    }>
      <DocumentPane><Title>{names[index]}</Title><Lead>{apps ? ['日历', '天气'][index] : roles ? ['可编辑内容', '仅可查看内容'][index] : ['编辑', '访客'][index]}</Lead></DocumentPane>
    </SplitLayout>
  );
}

function NavDemo() {
  const { phone } = useDesktop();
  const [current, setCurrent] = useState('appearance');
  const items = [
    ['appearance', '外观', 'sun-moon'],
    ['about', '关于本机', 'info'],
    ['site', '站点设置', 'globe-2'],
    ['security', '安全设置', 'shield-check'],
    ['apps', '应用管理', 'package'],
  ] as const;
  return (
    <SettingsLayout menuTitle="系统设置" section={current}
      title={items.find(([id]) => id === current)?.[1] ?? (current === 'roles' ? '角色管理' : '账号管理')}>
      <NavSidebar title="系统设置" aria-label="系统设置">
        {items.map(([id, label, icon]) => (
          <NavItem
            key={id}
            icon={icon}
            badge={id === 'apps' && <Badge value={3} label="3 项更新" />}
            current={current === id}
            onClick={() => setCurrent(id)}
          >
            {label}
          </NavItem>
        ))}
        <NavGroupLabel>账号</NavGroupLabel>
        <NavItem icon="users" current={current === 'accounts'} onClick={() => setCurrent('accounts')}>
          账号管理
        </NavItem>
        <NavItem icon="contact-round" current={current === 'roles'} onClick={() => setCurrent('roles')}>
          角色管理
        </NavItem>
      </NavSidebar>
      <AppMain>
        {phone && ['accounts', 'roles', 'apps'].includes(current) ? <DirectoryDemo key={current} roles={current === 'roles'} apps={current === 'apps'} /> : (
        <DocumentPane>
          <Title>
            {
              [...items.map(([id, label]) => [id, label]), ['accounts', '账号管理'], ['roles', '角色管理']].find(
                ([id]) => id === current,
              )?.[1]
            }
          </Title>
          {!phone && <Lead>左侧是应用导航，右侧是该页内容。</Lead>}
        </DocumentPane>)}
      </AppMain>
    </SettingsLayout>
  );
}

function PaneDemo() {
  const [page, setPage] = useState('menu');
  const [selected, setSelected] = useState('设计');
  const [draft, setDraft] = useState('');
  return (
    <Stack gap="sm">
      <SegmentedControl variant="panes" aria-label="应用分区" value={page} onChange={setPage}
        options={[{ value: 'menu', label: '目录' }, { value: 'main', label: '内容' }, { value: 'tools', label: '工具' }]} />
      <div hidden={page !== 'menu'}>
        <List>{['设计', '开发'].map((name) => (
          <ListItem key={name} title={name} selected={selected === name}
            onSelect={() => { setSelected(name); setPage('main'); }} />
        ))}</List>
      </div>
      <div hidden={page !== 'main'}>
        <Title>{selected}</Title>
        <Input aria-label="工作区备注" placeholder="工作区备注" value={draft} onChange={(event) => setDraft(event.target.value)} />
      </div>
      <div hidden={page !== 'tools'}>
        <Button onClick={() => { setDraft((value) => value + selected); setPage('main'); }}>将当前目录名加入备注</Button>
      </div>
    </Stack>
  );
}

function SegmentedDemo({ variant = 'settings' }: { variant?: 'default' | 'settings' | 'overlay' }) {
  const [titlebar, setTitlebar] = useState<'system' | 'windows' | 'macos'>('system');
  return (
    <div style={{ width: 'min(100%, 320px)', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <SegmentedControl
        variant={variant}
        aria-label="标题栏样式"
        value={titlebar}
        onChange={setTitlebar}
        options={[
          { value: 'system', label: '跟随系统' },
          { value: 'windows', label: 'Windows' },
          { value: 'macos', label: 'macOS' },
        ]}
      />
    </div>
  );
}

function ReorderSegmentsDemo() {
  const [order, setOrder] = useState<readonly string[]>(['概览', '近期', '收藏']);
  const [value, setValue] = useState('概览');
  return (
    <SegmentedControl
      aria-label="视图"
      value={value}
      onChange={setValue}
      onReorder={setOrder}
      options={order.map((item) => ({
        value: item,
        label: item,
        contextAction: {
          label: '移到最前',
          disabled: item === order[0],
          onClick: () => setOrder([item, ...order.filter((id) => id !== item)]),
        },
      }))}
    />
  );
}

function SegmentedThemeDemo() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      {(['light', 'dark'] as const).map((theme) => (
        <section
          key={theme}
          data-theme={theme}
          style={{ background: 'var(--bg-panel)', color: 'var(--text)', padding: 16, borderRadius: 'var(--ds-radius-lg)' }}
        >
          <Text>{theme === 'light' ? '浅色' : '暗色'}</Text>
          <SegmentedDemo />
        </section>
      ))}
    </div>
  );
}

function ThemeDemo({ settings }: { settings?: boolean }) {
  const [theme, setTheme] = useState<ThemeChoice>('auto');
  return (
    <div style={{ width: 'min(100%, 320px)' }}>
      <ThemePicker variant={settings ? 'settings' : 'cards'} value={theme} onChange={setTheme} />
    </div>
  );
}

function AccentDemo() {
  const [accent, setAccent] = useState('#0a84ff');
  return <AccentPicker variant="settings" colors={accents} value={accent} onChange={setAccent} />;
}

function BootAnimationDemo() {
  const [animation, setAnimation] = useState<BootAnimationName>('aurora');
  return (
    <Stack gap="md">
      <div
        className="ds-boot-surface"
        style={{
          display: 'grid',
          placeItems: 'center',
          height: 150,
          borderRadius: 'var(--ds-radius-lg)',
          border: '1px solid var(--border)',
        }}
      >
        <BootAnimationMark variant={animation} />
      </div>
      <BootAnimationPicker value={animation} onChange={setAnimation} />
    </Stack>
  );
}

function WallpaperDemo() {
  const [wallpaper, setWallpaper] = useState<WallpaperName>();
  const [busy, setBusy] = useState(false);
  const [motion, setMotion] = useState(false);
  return (
    <Stack gap="sm">
      <Desktop wallpaper={wallpaper} wallpaperMotion={motion} style={{ height: 180 }} />
      <WallpaperPicker value={wallpaper} onChange={setWallpaper} disabled={busy} />
      <Switch checked={motion} onCheckedChange={setMotion}>
        动态壁纸
      </Switch>
      <Switch checked={busy} onCheckedChange={setBusy}>
        模拟壁纸保存中
      </Switch>
    </Stack>
  );
}

export const appLayoutDoc: ComponentDoc = {
  name: { 'zh-CN': '应用布局', 'en-US': 'App layout' },
  summary: {
    'zh-CN': '应用窗口内的导航区与主内容区外框，负责横向排布和主区容器查询上下文。',
    'en-US':
      'Frame for the navigation area and main content inside an app window, handling horizontal layout and the main area container-query context.',
  },
  usage: [
    '在手机桌面打开外观设置，搜索或浏览全宽分组列表，点分类进入详情，再点主题进入勾选页。SettingsLayout 复用 NavSidebar 和 AppMain，自动为普通 settings 分段选项提供单选页。',
    '手机端在导航演示中打开账号管理或角色管理，再点列表中的条目查看详情。SplitLayout 标记 data-settings-split，列表选择时调用 useSettingsDetail 返回的函数。',
    '以 AppLayout 包住导航侧栏与 AppMain，主区按剩余宽度伸展。',
    'AppMain 提供容器查询上下文，内容区滚动与内边距由内部组件负责；需要浅雾工作台背景时可为 AppMain、Workspace 或 DocumentPane 设置 surface="ambient"。',
    '当前导航项与内容由调用方维护，布局本身不负责路由。',
  ],
  demos: [
    {
      title: '导航与主区',
      code: `<AppLayout>
  <NavSidebar title="应用导航" aria-label="应用导航"><NavItem icon="info" current>概览</NavItem></NavSidebar>
  <AppMain><DocumentPane><Title>概览</Title><Lead>主区随窗口宽度伸展。</Lead></DocumentPane></AppMain>
</AppLayout>`,
      layout: 'frame',
      render: () => (
        <AppLayout>
          <NavSidebar title="应用导航" aria-label="应用导航">
            <NavItem icon="info" current>
              概览
            </NavItem>
          </NavSidebar>
          <AppMain>
            <DocumentPane>
              <Title>概览</Title>
              <Lead>主区随窗口宽度伸展。</Lead>
            </DocumentPane>
          </AppMain>
        </AppLayout>
      ),
    },
  ],
  api: [
    {
      component: 'AppLayout',
      props: [
        {
          name: '…div 属性',
          type: "ComponentProps<'div'>",
          description: '横向排布导航与主区，透传 className / ref 等属性。',
        },
      ],
    },
    {
      component: 'AppMain',
      props: [
        {
          name: 'surface',
          type: "'default' | 'ambient'",
          default: "'default'",
          description: 'default 沿用外层底色；ambient 为主内容区启用柔和顶部微光与浅雾画布，并透出内层工作区。',
        },
        { name: '…div 属性', type: "ComponentProps<'div'>", description: '可伸展的内容列，提供容器查询上下文。' },
      ],
    },
    {
      component: 'DocumentPane',
      props: [
        {
          name: 'surface',
          type: "'default' | 'ambient'",
          default: "'default'",
          description: 'default 沿用外层底色；ambient 提供柔和顶部微光与浅雾背景，衬托应用卡片与详情面板。',
        },
        {
          name: '…div 属性',
          type: "ComponentProps<'div'>",
          description: '主区滚动文档容器，透传 className / ref 等属性。',
        },
      ],
    },
  ],
  a11y: ['布局不改变子控件的语义与键盘顺序；导航区域需单独提供可访问名称。'],
};

export const settingsRowDoc: ComponentDoc = {
  name: { 'zh-CN': '设置行', 'en-US': 'Settings row' },
  summary: {
    'zh-CN': '独立卡片或连续分组的设置行，支持标签旁控件和下方预览内容。',
    'en-US':
      'Settings rows for standalone cards or shared groups, with controls beside labels and previews below.',
  },
  usage: [
    '常规设置用默认布局，标签在左、控件在右。多项设置可用 Stack gap="sm" 纵向排列。',
    '连续设置用 Panel flush muted 包裹 grouped 行，共用底色与外框，相邻行显示分隔线。FormSection 可提供分组标题。',
    '选择器与保存按钮组合时，用 Inline wrap={false} 保持同一行，限制选择器宽度并允许窄窗口收缩。',
    '壁纸等需要整行预览的设置使用 stacked，标题旁的按钮放在 actions，预览内容放在 children。',
    '设置面板可放入 AppMain，内容宽度不足时操作与预览自动换行。选中状态与持久化由宿主管理。',
  ],
  demos: [
    {
      title: '一行一个表单项',
      layout: 'stack',
      code: settingsSource,
      render: () => <EditableSettingsRowDemo />,
    },
    {
      title: '连续分组设置',
      description: '设置行共享中性底色与外框，控件靠右排列，帮助通过问号按需显示。',
      layout: 'stack',
      code: settingsSource,
      render: () => <GroupedSettingsRowDemo />,
    },
    {
      title: '系统设置的外观布局',
      description: '试试切换主题选项、Dock 样式或壁纸。示例状态仅用于本页预览。',
      layout: 'frame',
      code: settingsSource,
      render: () => <SettingsRowDemo />,
    },
    {
      title: '个人账号的锁屏设置',
      description: '标题右侧放置保存和读取操作。字段用分隔线区分，窄处可换行。',
      layout: 'stack',
      code: lockSettingsSource,
      render: () => <LockSettingsDemo />,
    },
  ],
  api: [
    {
      component: 'SettingsRow',
      props: [
        { name: 'grouped', type: 'boolean', default: 'false', description: '嵌入共用外框的连续行，配合 Panel flush muted 使用。' },
        { name: 'label', type: 'string', description: '必填，可见标签及设置组名称。' },
        { name: 'tip', type: 'string', description: '标签旁的问号悬停提示，用于收起说明小字以保持设置行紧凑。' },
        { name: 'required', type: 'boolean', default: 'false', description: '标签显示必填星号，内部控件仍需提供 required 或 aria-required。' },
        {
          name: 'layout',
          type: "'inline' | 'stacked'",
          default: 'inline',
          description: '左右排列或标题与预览上下排列。',
        },
        {
          name: 'actions / children',
          type: 'ReactNode',
          description: '堆叠布局的标题栏操作，以及右侧控件或下方内容。',
        },
      ],
    },
  ],
  a11y: [
    '可见标签通过 aria-labelledby 命名设置组，各控件仍提供自己的名称。',
    'grouped 只改变表面样式，保留行名称、帮助、焦点和子控件禁用状态。',
    'Tab 顺序沿用文档顺序，窄容器折行保留全部操作。',
  ],
};

export const navDoc: ComponentDoc = {
  name: { 'zh-CN': '导航侧栏', 'en-US': 'Nav sidebar' },
  summary: {
    'zh-CN':
      '按功能分组的应用导航，统一侧栏底色、标题、图标底块、行高与选中态；数据列表侧栏使用 SplitLayout + Sidebar。',
    'en-US':
      'App navigation grouped by function with unified sidebar background, title, icon block, row height, and selected state; data-list sidebars use SplitLayout + Sidebar.',
  },
  usage: [
    '固定功能入口使用 NavSidebar 与 NavItem；应用窗口内存在分组导航时，NavSidebar 设置 as="aside"，否则默认输出 nav。',
    '当前页用 current 标记，渲染为 aria-current="page"；分组用 NavGroupLabel，图标块由组件统一绘制。',
    '菜单项需要显示数量时，把 Badge 传给 badge，靠右显示；label 说明数量的含义。',
    '设置类常驻入口可放 footer，固定在侧栏底部，主体内容随之内部滚动。',
    '需要搜索、计数、可新增的数据列表用 SplitLayout + Sidebar，不要另写一套选中态。',
  ],
  demos: [
    {
      title: '系统设置式导航',
      code: `<AppLayout>
  <NavSidebar title="系统设置" aria-label="系统设置">
    <NavItem icon="sun-moon" current onClick={…}>外观</NavItem>
    <NavItem icon="package" badge={<Badge value={3} label="3 项更新" />}>应用管理</NavItem>
    <NavGroupLabel>账号</NavGroupLabel>
    <NavItem icon="users">账号管理</NavItem>
  </NavSidebar>
  <AppMain>…</AppMain>
</AppLayout>`,
      layout: 'frame',
      render: () => <NavDemo />,
    },
  ],
  api: [
    {
      component: 'NavSidebar',
      props: [
        { name: 'title', type: 'ReactNode', description: '导航标题。' },
        {
          name: 'as',
          type: "'nav' | 'aside'",
          default: 'nav',
          description: '外层语义；内部嵌套分组 nav 时使用 aside。',
        },
        {
          name: 'footer',
          type: 'ReactNode',
          description: '固定在侧栏底部的区域（如设置入口），提供后主体改为内部滚动。',
        },
      ],
    },
    {
      component: 'NavItem',
      props: [
        { name: 'icon', type: 'IconName', description: '左侧图标块。' },
        { name: 'current', type: 'boolean', description: '当前页。' },
        { name: 'badge', type: 'ReactNode', description: '右侧的数量或状态，通常是 Badge。' },
      ],
    },
  ],
  a11y: ['NavSidebar 使用 nav 元素，导航项是原生 button，当前页 aria-current="page"；聚焦显示内缩焦点环。'],
};

export const spinnerDoc: ComponentDoc = {
  name: { 'zh-CN': '加载指示器', 'en-US': 'Spinner' },
  summary: {
    'zh-CN': '加载指示，用于窗口或区域首次加载。局部加载优先在原位置显示"正在读取…"文字，避免布局跳动。',
    'en-US':
      'Loading indicator for first loads of windows or areas; prefer in-place reading text for partial loads to avoid layout jumps.',
  },
  usage: [
    'role="status" 并带名称；需要更具体的说明时传 label。',
    '尺寸 26px，如需更小请在容器内用 transform 缩放，不新增尺寸变体。',
  ],
  demos: [
    {
      title: '加载中',
      code: `<Spinner />
<Spinner label="正在读取令牌…" />`,
      render: () => (
        <>
          <Spinner />
          <span>正在读取令牌…</span>
        </>
      ),
    },
  ],
  api: [
    {
      component: 'Spinner',
      props: [{ name: 'label', type: 'string', default: "'加载中'", description: '无障碍名称。' }],
    },
  ],
  a11y: ['role="status"；系统开启"减少动态效果"时放慢旋转。'],
};

export const pickersDoc: ComponentDoc = {
  name: { 'zh-CN': '分段控件', 'en-US': 'Segmented control' },
  summary: {
    'zh-CN': '在一小组互斥选项间切换，以公共选中态展示当前值。',
    'en-US':
      'Switches among a small set of mutually exclusive options, showing the current value with the shared selected state.',
  },
  usage: [
    '通过 options 提供值与文字，value + onChange 由调用方控制。',
    '暗色选中项使用强调色浅底、细轮廓与加粗的主题文字，settings 的零宽边框也保留内侧选中轮廓。悬停保持当前选中态，键盘焦点独立显示。',
    'options 中的 disabled 可逐项禁用，适合受主题或宿主能力限制的选项；控件的 disabled 禁用整组。',
    '控制中心使用等宽短选项，系统设置使用紧凑的 settings 外观；长说明可作为 description 显示悬停提示和无障碍名称。',
    '壁纸和图片上使用 overlay 外观。液态玻璃下使用自适应字色与半透明选中底板；高对比度或减少透明度时恢复主题衬底。',
  ],
  demos: [
    {
      title: '拖动排序与右键操作',
      code: `<SegmentedControl aria-label="视图" value={value} onChange={setValue} onReorder={setOrder}
  options={order.map(item => ({ value: item, label: item,
    contextAction: { label: '移到最前', disabled: item === order[0], onClick: () => moveToStart(item) } }))} />`,
      render: () => <ReorderSegmentsDemo />,
    },
    {
      title: '手机应用分区',
      description: '选择目录进入内容，输入备注后切到工具再返回。分区保持挂载，草稿随窗口保留。',
      code: `const [page, setPage] = useState('menu');
<SegmentedControl variant="panes" aria-label="应用分区" value={page} onChange={setPage}
  options={[{ value: 'menu', label: '目录' }, { value: 'main', label: '内容' }, { value: 'tools', label: '工具' }]} />
<div hidden={page !== 'menu'}>…</div>
<div hidden={page !== 'main'}>…</div>
<div hidden={page !== 'tools'}>…</div>`,
      render: () => <PaneDemo />,
    },
    {
      title: '标题栏样式',
      code: `const [titlebar, setTitlebar] = useState<'system' | 'windows' | 'macos'>('system');
<SegmentedControl variant="settings" aria-label="标题栏样式" value={titlebar} onChange={setTitlebar}
  options={[{ value: 'system', label: '跟随系统' }, { value: 'windows', label: 'Windows' }, { value: 'macos', label: 'macOS' }]} />`,
      render: () => <SegmentedDemo />,
    },
    {
      title: '亮暗选中态',
      code: '<div data-theme="dark"><SegmentedControl variant="settings" aria-label="外观" options={options} value={value} onChange={setValue} /></div>',
      render: () => <SegmentedThemeDemo />,
    },
    {
      title: '控制中心分段选项',
      code: `<SegmentedControl aria-label="标题栏样式" value={titlebar} onChange={setTitlebar}
  options={[{ value: 'system', label: '跟随系统' }, { value: 'windows', label: 'Windows' }, { value: 'macos', label: 'macOS' }]} />`,
      render: () => <SegmentedDemo variant="default" />,
    },
    {
      title: '图片上的紧凑选项',
      code: `<Desktop wallpaper="sequoia" style={{ height: 100, display: 'grid', placeItems: 'center' }}>
  <SegmentedControl variant="overlay" aria-label="标题栏样式" value={titlebar} onChange={setTitlebar}
    options={[{ value: 'system', label: '跟随系统' }, { value: 'windows', label: 'Windows' }, { value: 'macos', label: 'macOS' }]} />
</Desktop>`,
      render: () => (
        <Desktop wallpaper="sequoia" style={{ height: 100, display: 'grid', placeItems: 'center' }}>
          <SegmentedDemo variant="overlay" />
        </Desktop>
      ),
    },
  ],
  api: [
    {
      component: 'SegmentedControl<T>',
      props: [
        { name: 'variant / options[].icon', type: 'navigation / IconName', description: '导航模式使用独立圆角选中底，可搭配选项图标。' },
        {
          name: 'options',
          type: '{ value: T; label: string; description?: string; disabled?: boolean }[]',
          description: '必填。description 提供提示与无障碍名称，disabled 使用原生按钮禁用单项。',
        },
        { name: 'value / onChange', type: 'T / (v: T) => void', description: '必填。' },
        { name: 'onReorder', type: '(values: readonly T[]) => void', description: '拖动或键盘排序后返回完整顺序。禁用项固定且不能跨越。' },
        { name: 'options[].contextAction', type: 'SegmentedContextAction', description: '单项右键操作，提供 label、onClick 和可选的 icon、disabled。' },
        {
          name: 'initialValue',
          type: 'T',
          description: '可选，首次挂载时的起始值；跨视图重新挂载控件时让弹性滑块从上一选项滑入当前值，遵循减少动态效果设置。',
        },
        { name: 'aria-label', type: 'string', description: '必填，分组名称。' },
        { name: 'disabled', type: 'boolean', default: 'false', description: '禁用整组按钮，与单项 disabled 合并。' },
        {
          name: 'iconOnly',
          type: 'boolean',
          default: 'false',
          description: '只显示图标，label 改为无障碍名称与悬停提示；每个选项都要提供 icon。',
        },
        {
          name: 'variant',
          type: "'default' | 'settings' | 'overlay' | 'navigation' | 'panes'",
          description: '可选常规、设置、图片叠放、导航或手机分区。panes 放大触控区域，空间不足时横向滚动并让选中项可见。',
        },
      ],
    },
  ],
  a11y: [
    '分组使用 role="group" 与提供的名称；选项为原生 button，aria-pressed 表达当前值。description 提供悬停提示和选项的无障碍名称。',
    '聚焦选项后按 Ctrl + Shift + 左右方向键移位。Shift + F10 或菜单键打开该项的操作，Esc 关闭。排序与菜单操作均保留选中值。',
    'Tab 聚焦可用选项，Enter 或空格选择。禁用项退出 Tab 顺序。overlay 在减少透明度 / 增加对比度时使用实色底板，强制颜色时保留选中和焦点。',
  ],
};

export const themePickerDoc: ComponentDoc = {
  name: { 'zh-CN': '主题选择器', 'en-US': 'Theme picker' },
  summary: {
    'zh-CN': '自动、浅色和深色选择，支持控制中心预览卡片与外观页分段按钮。',
    'en-US':
      'Automatic, light, and dark choices, supporting control-center preview cards and segmented buttons on the appearance page.',
  },
  usage: [
    'value 取 auto / light / dark，onChange 回调新的主题选择。',
    '组件只显示选择状态，由宿主应用 data-theme；本页示例不修改文档桌面的外观。',
  ],
  demos: [
    {
      title: '控制中心预览卡片',
      code: '<ThemePicker value={theme} onChange={setTheme} />',
      render: () => <ThemeDemo />,
    },
    {
      title: '设置页分段按钮',
      code: '<ThemePicker variant="settings" value={theme} onChange={setTheme} />',
      render: () => <ThemeDemo settings />,
    },
  ],
  api: [
    {
      component: 'ThemePicker',
      props: [
        { name: 'value', type: 'ThemeChoice', description: '必填，auto / light / dark。' },
        { name: 'onChange', type: '(value: ThemeChoice) => void', description: '必填，选择变化回调。' },
        { name: 'variant', type: "'cards' | 'settings'", default: 'cards', description: '色块预览或紧凑分段按钮。' },
      ],
    },
  ],
  a11y: ['卡片是带文字名称的原生按钮，以 aria-pressed 表达选中状态。'],
};

export const accentPickerDoc: ComponentDoc = {
  name: { 'zh-CN': '强调色选择器', 'en-US': 'Accent picker' },
  summary: {
    'zh-CN': '带名称的颜色圆点列表，用外圈描边标记当前强调色。',
    'en-US': 'Named color-dot list that marks the current accent with an outer ring.',
  },
  usage: [
    'colors 由调用方提供，每项同时包含 value 和可读名称 label。',
    '组件回调选择的颜色值，实际主题变量由宿主更新。',
  ],
  demos: [
    {
      title: '颜色选择',
      description: '选择颜色只改变当前示例的选中状态。',
      code: `const [accent, setAccent] = useState('#0a84ff');
const accents = [
  { value: '#0a84ff', label: '蓝色' }, { value: '#bf5af2', label: '紫色' },
  { value: '#ff375f', label: '粉色' }, { value: '#ff9f0a', label: '橙色' }, { value: '#30d158', label: '绿色' },
];
<AccentPicker variant="settings" colors={accents} value={accent} onChange={setAccent} />`,
      render: () => <AccentDemo />,
    },
  ],
  api: [
    {
      component: 'AccentPicker',
      props: [
        { name: 'colors', type: '{ value: string; label: string }[]', description: '必填，带名称的颜色选项。' },
        {
          name: 'value / onChange',
          type: 'string / (value: string) => void',
          description: '必填，当前颜色与变更回调。',
        },
        { name: 'variant', type: "'default' | 'settings'", description: '设置行中使用 settings，色卡可换行。' },
      ],
    },
  ],
  a11y: ['每个颜色按钮有 aria-label 与 title，选中通过 aria-pressed 表达；名称不依赖色彩识别。'],
};

export const bootAnimationPickerDoc: ComponentDoc = {
  name: { 'zh-CN': '启动加载动画', 'en-US': 'Boot animation' },
  summary: {
    'zh-CN': '浅 / 深色自适应的七种纯 CSS 启动加载特效与缩略预览选择器。',
    'en-US': 'Seven light/dark adaptive CSS boot loading animations with a live thumbnail picker.',
  },
  usage: [
    'BootAnimationMark 与 BootAnimationPicker 共用七种内置特效（windows / orbital / aurora / prism / ripple / cube / cube3），全部颜色来自当前浅 / 深色与强调色令牌。动画预览等宽铺满可用空间，窄窗口自动换行。',
    '搭配 .ds-boot-surface 使用明亮通透的浅 / 深色主题底板；不依赖外部图片，切换阶段时不重挂外层节点。',
    '系统开启减少动态效果时保持静态图形，强制颜色模式下回退系统高亮与画布色。',
  ],
  demos: [
    {
      title: '启动动画与缩略选择',
      layout: 'stack',
      code: `const [animation, setAnimation] = useState<BootAnimationName>('aurora');
<div className="ds-boot-surface">
  <BootAnimationMark variant={animation} />
</div>
<BootAnimationPicker value={animation} onChange={setAnimation} />`,
      render: () => <BootAnimationDemo />,
    },
  ],
  api: [
    {
      component: 'BootAnimationMark',
      props: [
        {
          name: 'variant',
          type: "'windows' | 'orbital' | 'aurora' | 'prism' | 'ripple' | 'cube' | 'cube3'",
          default: "'aurora'",
          description: '加载特效样式。',
        },
        { name: 'size', type: "'sm' | 'md'", default: "'md'", description: 'md 用于全屏启动页，sm 用于缩略卡片。' },
      ],
    },
    {
      component: 'BootAnimationPicker',
      props: [
        { name: 'value / onChange', type: 'BootAnimationName / (v: BootAnimationName) => void', description: '必填，当前选择与回调。' },
        { name: 'presets', type: 'readonly BootAnimationName[]', description: '可选，限定展示的预设顺序或子集。' },
        { name: 'disabled', type: 'boolean', default: 'false', description: '禁用整组按钮。' },
        { name: 'labels', type: 'Partial<BootAnimationPickerLabels>', description: '覆盖组名与各预设文案。' },
      ],
    },
  ],
  a11y: ['分组使用 role="group"，每个选项为原生按钮并以 aria-pressed 表达当前选择，支持键盘 Tab、Enter 与空格。'],
};

export const wallpaperPickerDoc: ComponentDoc = {
  name: { 'zh-CN': '壁纸选择器', 'en-US': 'Wallpaper picker' },
  summary: {
    'zh-CN': '在同一缩略图网格选择内置预设、上传图片或宿主提供的壁纸。',
    'en-US': 'Choose built-in presets, uploaded images, and host-provided wallpapers in one thumbnail grid.',
  },
  usage: [
    'value 使用 WallpaperName，onChange 交给宿主更新预设。有效的 additional.value 优先选中附加壁纸，然后依次使用上传图片与预设。',
    'additional.options 提供 id、名称和封面。封面支持同源路径与本地图片地址，有独立 dark 封面时随主题淡化切换。',
    '内置预设和附加壁纸共用名称、尺寸、圆角与选中边框。每项可提供 settings，齿轮作为独立按钮调用宿主设置入口。',
    'showPresets={false} 可单独展示宿主场景，封面可设置 nightTint，以同一构图渲染深色预览。',
    'presets 可限制内置预设列表。缺省时保留完整列表，宿主可以将部分场景交由扩展包提供。',
    '独立桌面的控制中心与系统设置共用此选择器，上传、保存和恢复预设由宿主调用既有接口。',
    'Desktop 的 wallpaperUrl 可显示宿主提供的同源图片路径，wallpaper 指定预设回退。',
    '上传图片与媒体封面居中覆盖容器并保持比例，视口外的部分裁切，背景使用单张画面铺满。',
    '宿主提供已经按主题调色的静态图片时，可用 --ds-wallpaper-dark-filter: none 保留原图亮度。',
    'Desktop 的 wallpaperMotion 开启动态壁纸：渐变预设叠加变形光斑与摆动色带，图片壁纸缓慢推移；系统减弱动态效果时保持静止。',
    'Desktop 与独立 Wallpaper 的浅色壁纸共用 18% 深灰蒙版，通过 --ds-wallpaper-scrim 调整。蒙版覆盖图片、动态场景与轮播，位于界面内容下方且不接收指针，暗色主题取透明值。',
    'aquarium（水族馆「深海秘境」：海底画作上的光柱与 SVG 鱼群，18 条鱼摆尾滑行、远小近大，张嘴时连续吐泡）、forest（森林「晨雾秘境」：流动薄雾、瀑布水线、湖面波纹、摇曳与飘落的叶子）、grassland（草原「风的牧场」：随风摆动的草丛与草茎、吃草的牛羊、云带与山谷薄雾）、galaxy（星空「星海之境」：漂移的星云、行星光环、闪烁的星星、星尘与流星）是手绘画作上的 SVG / Canvas 动画，选中时才按需加载场景代码与画作；深色主题切到各自的夜景（森林另有月亮、星星与萤火虫）。未开启 wallpaperMotion 或系统减弱动态效果时画面完整但静止。开启动态后，水族馆的鱼躲开指针，点击空白处惊散鱼群并冒出气泡；森林随指针轻微视差、散出光点，划过湖面泛起涟漪，点击空白处迸出一簇光点（按钮、链接、输入框、窗口、菜单栏、Dock、图标与 data-desktop-interactive 区域除外）。',
    '传入 Desktop.wallpaperMedia 或 Wallpaper.media 可播放宿主提供的同源视频。light、dark 分别包含 video、poster 路径，按最近的 data-theme 切换。',
    '媒体可来自同源文件或无扩展名的资源处理器，例如 /media/serve?asset=scene%2Fday.jpg。查询参数支持百分号编码，宿主负责资源访问校验。',
    '媒体封面、视频、雨滴前景与鱼类图集也接受浏览器生成的 Blob URL。宿主可预先取得素材供离线或锁屏展示，负责会话归属、授权及 URL.revokeObjectURL 清理。减少动态效果与页面可见性仍控制动画。',
    '也可传入 effect: "rain" 和两种主题的同源 poster。雨滴与底图独立，亮暗切换时持续播放。nightTint 可调暗深色海报。',
    'effect: "landscape" 使用宿主提供的 forest、grassland 或 galaxy 场景素材。landscape 包含 kind 和 assets，按 landscapeAssetKeys(kind) 提供完整图层。素材接受同源或 Blob 地址，动画遵循动态开关、页面可见性与减少动态效果。',
    'effect: "image" 展示 light / dark 的 poster。切换图片时保留上一帧，等新图加载完成后用 0.8 秒淡入，加载失败保留旧图。支持同源地址、Blob URL、主题切换与封面就绪回调；减少动态效果时直接切换，适合图片幻灯片。',
    'overlay 可提供中灰前景 MP4。保持 overlay 地址一致时，换底图沿用同一播放进度。前景以 #808080 为中性，高光与阴影叠加在底图上。',
    'rainEnabled 控制独立雨滴层，默认开启。rainDensity 取 sparse、normal 或 dense，默认 normal，调整内置雨滴的数量。使用 overlay 时由宿主提供对应密度的视频。',
    'effect: "aquarium" 使用两张底图与 aquarium 配置。sprites 提供同源十帧鱼类图集。vectorFish 为 true 时按已声明的鱼种绘制 SVG 鱼，无需加载图集。fishSpecies 选择已提供的鱼，fishCount 为 1–48，bubbleSize 为 50–200%，bubbleDensity 为 0–100，0 关闭气泡。normalizeAquariumOptions 可按可用鱼类规整宿主偏好。',
    '水族馆在切换底图、主题或气泡参数时保留当前鱼群。切换鱼类与数量时重新布置鱼群，减少动态效果与页面可见性共同控制动画和指针交互。',
    '切换主题时，等待目标封面加载再淡化画面。视频就绪前显示目标封面，淡化结束后释放旧视频。关闭动态、减少动态效果或隐藏标签页时显示封面。',
    'Desktop.onWallpaperReady 与 Wallpaper.onReady 在当前主题封面完成加载或加载失败时回调，参数为该封面地址。渐变或内置场景回调传 undefined。宿主可据此安排启动遮罩，图片换源与卸载会清理旧加载回调。',
    'Wallpaper 是 Desktop 内部的壁纸层，也可单独铺在登录页等全屏背景里；指针交互只在 .ds-desktop 或带 data-wallpaper-scope 的祖先内生效。isSceneWallpaper / isDynamicWallpaper 判断壁纸类型，宿主可在选中动态壁纸时一并开启 wallpaperMotion。',
  ],
  demos: [
    {
      title: '壁纸预览与保存中状态',
      layout: 'stack',
      code: `const [wallpaper, setWallpaper] = useState<WallpaperName>();
<Desktop wallpaper={wallpaper} wallpaperMotion={motion} style={{ height: 180 }} />
<WallpaperPicker value={wallpaper} onChange={setWallpaper} disabled={busy} />`,
      render: () => <WallpaperDemo />,
    },
    {
      title: '昼夜图片背景',
      layout: 'stack',
      code: `const poster = new URL('../../assets/preview-lake.svg?no-inline', import.meta.url).pathname;
<Desktop wallpaperMedia={{
  effect: 'image',
  light: { poster },
  dark: { poster },
  nightTint: true,
}} style={{ height: 240, position: 'relative' }} />`,
      render: () => <Desktop wallpaperMedia={{
        effect: 'image',
        light: { poster: stillPoster },
        dark: { poster: stillPoster },
        nightTint: true,
      }} style={{ height: 240, position: 'relative' }} />,
    },
    {
      title: '自定义水族馆鱼群与气泡',
      layout: 'stack',
      code: aquariumSource,
      render: () => <AquariumWallpaperDemo />,
    },
    {
      title: '设置页的预设、上传图和附加壁纸',
      layout: 'stack',
      code: settingsSource,
      render: () => <WallpaperSettingsDemo />,
    },
    {
      title: '自定义底图与独立雨滴',
      layout: 'stack',
      code: settingsSource,
      render: () => <RainWallpaperDemo />,
    },
  ],
  api: [
    {
      component: 'Desktop / Wallpaper',
      props: [
        {
          name: 'Desktop.cardStyle',
          type: "'frosted' | 'liquid'",
          default: "'frosted'",
          description:
            '亮暗主题支持毛玻璃和液态玻璃。',
        },
        {
          name: 'Desktop.wallpaperContrast',
          type: "'standard' | 'enhanced'",
          default: "'standard'",
          description: '增强模式为浅色壁纸采用 10% 深灰蒙版，毛玻璃面板采用半透明灰底与更明亮的次要文字。适合白字工作区，壁纸镜像页需独立启用。',
        },
        {
          name: 'Desktop.wallpaperDim',
          type: 'number',
          default: 'undefined',
          description: '浅色蒙版百分比 0–100。省略时使用主题令牌，暗色为透明。宿主负责保存与同步；wallpaperScrim(opacity, dark) 可生成镜像蒙版值，需同时提供 --ds-wallpaper-scrim-color。',
        },
        {
          name: 'wallpaperMedia / media',
          type: 'WallpaperMedia',
          description: 'light / dark 可用视频与封面，支持同源路径与 Blob URL。effect="image" 只显示图片。effect="rain" 可选 nightTint、overlay、rainEnabled 与 rainDensity。',
        },
        {
          name: 'media.aquarium',
          type: 'AquariumOptions & { sprites: AquariumSprites; vectorFish?: boolean }',
          description: 'effect="aquarium" 时必填。提供鱼类、数量、气泡参数和包内图集地址，vectorFish 可启用分层 SVG 鱼群。',
        },
        { name: 'onWallpaperReady / onReady', type: '(source?: string) => void', description: '当前主题封面加载完成或失败的通知，供宿主协调启动显示。' },
      ],
    },
    {
      component: 'resolveDesktopCardStyle(preferred, dark) / useDesktop()',
      props: [
        {
          name: 'resolveDesktopCardStyle',
          type: '(preferred: DesktopCardStyle, dark: boolean) => DesktopCardStyle',
          description: '返回有效材质，供宿主显示选中项并保留原偏好。浅色返回 frosted，暗色返回 preferred。',
        },
        {
          name: 'useDesktop().cardStyle / .dark',
          type: 'DesktopCardStyle / boolean | undefined',
          description: '最近 Desktop 的有效材质和主题。Desktop 外部的 dark 为 undefined，cardStyle 默认 frosted。',
        },
      ],
    },
    {
      component: 'WallpaperPicker',
      props: [
        { name: 'value', type: 'WallpaperName', description: '当前预设名称。缺省时所有预设均为未选中。' },
        { name: 'disabled', type: 'boolean', description: '保存期间禁用全部按钮，保留当前选中状态。' },
        { name: 'onChange', type: '(value: WallpaperName) => void', description: '显示内置预设时必填，接收选中的预设。' },
        { name: 'showPresets', type: 'boolean', default: 'true', description: '为 false 时只显示宿主提供的选项。' },
        { name: 'presets', type: 'readonly WallpaperName[]', description: '限定显示的内置壁纸。缺省时显示全部。' },
        {
          name: 'custom',
          type: '{ url?: string; selected?: boolean; onClick: () => void }',
          description: '保留已上传图片的缩略图。selected=false 可取消选中，点击由宿主处理。',
        },
        {
          name: 'additional',
          type: '{ options: readonly WallpaperPickerOption[]; value?: string; onChange: (id: string) => void }',
          description: '附加壁纸与当前 ID。每项通过 id、label 和 poster: { light, dark?, nightTint? } 提供缩略图。',
        },
        {
          name: 'additional.options[].settings',
          type: '{ onClick: MouseEventHandler<HTMLButtonElement>; expanded?: boolean; controls?: string }',
          description: '可选的设置按钮及展开状态、受控面板 ID。点击设置仅调用 onClick，界面由宿主提供。',
        },
      ],
    },
  ],
  a11y: [
    '缩略图和齿轮使用相邻的原生按钮，支持 Tab、Enter 和空格。当前壁纸由 aria-pressed 标记，设置按钮支持 aria-expanded / aria-controls。',
    '设置按钮名称来自 wallpaperPicker.settings(name)，支持 ConfigProvider 中英文文案与覆盖。disabled 同时禁用选择和设置。',
    '壁纸视频静音播放，雨滴层不接受指针和键盘操作。系统减少动态效果时，壁纸和缩略图直接切换封面。',
  ],
};

export const calendarDoc: ComponentDoc = {
  name: { 'zh-CN': '日历', 'en-US': 'Calendar' },
  summary: {
    'zh-CN': '月历：上下月切换、周标题、今日高亮，相邻月份淡化。用于菜单栏时钟的日历弹层。',
    'en-US':
      'Month view with previous / next months, weekday header, today highlight, and dimmed adjacent months, used by the menu-bar clock popover.',
  },
  usage: [
    'today 缺省为当前日期，测试或截图时可固定。',
    '目前只做展示与翻月，不含日期选择；需要选择日期时扩展 onSelect。',
  ],
  demos: [
    {
      title: '日历弹层内容',
      code: `<Calendar />`,
      render: () => (
        <Panel style={{ width: 260 }}>
          <Calendar />
        </Panel>
      ),
    },
  ],
  api: [
    {
      component: 'Calendar',
      props: [{ name: 'today', type: 'Date', default: 'new Date()', description: '高亮的日期。' }],
    },
  ],
  a11y: ['翻月按钮带 aria-label；今日以填充强调色表达，并非唯一信息（数字仍可读）。'],
};
