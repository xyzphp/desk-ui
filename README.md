# desk-ui

[![CI](https://github.com/xyzphp/desk-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/xyzphp/desk-ui/actions/workflows/ci.yml)
[![Docs](https://github.com/xyzphp/desk-ui/actions/workflows/docs.yml/badge.svg)](https://xyzphp.github.io/desk-ui/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

面向后台应用与浏览器桌面的 React 组件库 `@xyzos/desk-ui`，以及用它自己搭成的组件文档站。

A React 19 + TypeScript component library for admin apps and browser desktops — forms, data display and feedback, plus a full desktop shell — with a documentation site built from the library itself.

**组件文档 / Docs：<https://xyzphp.github.io/desk-ui/>**

`DesktopPager` 支持图标与小组件按行分页、空白处上下滑动、触摸和键鼠翻页、跨页排序和多格应用组。2×2 和 3×3 应用组自动排布全部成员，支持组内拖动排序和拖出。示例见桌面图标网格文档。

文档站的桌面首次打开时使用「紫峰」壁纸，并关闭壁纸动态。在控制中心可切换壁纸和主题。内容区默认使用慢速多彩柔光，外观设置和取色器示例可调整光斑数量、大小、分布与动效。

设置 `Desktop wallpaperDim="auto"` 可按壁纸亮度调节全局蒙版（0%–24%），暗色主题、暗色壁纸和无法采样时为 0%。通过 `onWallpaperDimChange` 同步镜像页，仍支持传入固定百分比。液态玻璃的 `glassTransparency` 默认为 80。小组件采用 4px 基础模糊，按局部亮度调节深色蒙层（0%–50%），保留壁纸色彩、边缘高光和柔影。

## 特性

- **153 个组件文档页，6 个分类**：基础、表单、反馈、布局、数据、桌面系统，每个组件都有可操作示例、属性表与无障碍说明；使用指南内置 LLMs 文档页，构建时自动生成 `llms.txt`、完整参考与逐组件 Markdown。
- **完整的桌面壳**：桌面与图标网格、窗口（macOS / Windows 两种标题栏）、Dock 与任务栏、菜单栏、开始菜单、启动台、窗口切换、命令面板、通知中心、锁屏、右键菜单与动态场景壁纸。
- **后台常用组件**：表单与选择器（日期 / 时间 / 范围、搜索选择、标签输入、取色器）、表格与分页、树与权限树、上传与图片裁剪、Markdown 编辑与渲染、消息线程、图表、AI 编辑工具条、倒计时进度与可复制临时值。
- `PermissionTree` 和 `SelectionTree` 支持 `layout="menu"`，用单列菜单树展示分组和选中数量，支持按路径搜索、组内排序和批量勾选。
- **主题**：设计令牌（CSS 变量）统一颜色、圆角、间距与字号，支持浅色、深色与高对比度。
- 壁纸预设与宿主壁纸使用一致的缩略图，可提供独立设置入口。亮暗主题支持毛玻璃和液态玻璃。旧的 clear 和 refractive 偏好统一按液态玻璃处理。液态玻璃采用分层透明度与方向性边缘反光。液态玻璃小组件采用白色前景和分区自适应深色蒙层。通知抽屉支持分区蒙层和独立字色。液态玻璃按组件分配透明度，根据局部背景调整文字、阴影和柔化程度，实色控件使用主题文字。液态玻璃的彩虹边光跟随鼠标移动，移出后淡出。卡片随鼠标轻微倾斜并显示局部光点，支持减少动态效果、减少透明度和增加对比度。
- 后台顶栏模式切换采用玻璃胶囊，文字跟随主题。分段控件支持逐项禁用，并提供适合图片叠放的 `overlay` 外观。液态玻璃桌面下使用随主题切换的文字与半透明选中底板，减少透明度或高对比度时使用主题衬底。
- DesktopCard 默认毛玻璃与 `overlay` 外观共用 10% 白色底色、20px 模糊、白色文字和渐隐高光，时钟、卡片便签和工具条沿用同一材质。输入控件使用当前主题的底色与文字。毛玻璃可通过 `tilt` 开启倾斜，独立侧栏可复用 `useDesktopCardTilt`。
- 自定义桌面布局可使用 `ds-glass-surface` 共用卡片材质，嵌套区组合 `ds-glass-surface--inset`。暗色分段控件通过强调色底板与细选中轮廓呈现当前项，文档站提供亮暗对照。
- 分段验证码支持逐位显示、整段粘贴和数字自动填充，`block` 模式让各格均分表单宽度，兼容玻璃表面、键盘与错误状态。
- 壁纸支持宿主预先取得的 Blob 图片、视频和动画图集，按比例居中覆盖容器。Button 与 IconButton 的 loading 状态提供加载图标、禁用反馈和 aria-busy。默认与 danger 按钮悬停时保留主题底色，适合直接叠放在壁纸上，文档页提供对照示例。CodeBlock 可通过 `bordered={false}` 嵌入已有面板，与公共侧栏布局共用外框。
- 锁屏支持账号玻璃卡片与全屏玻璃遮罩，跟随毛玻璃和液态玻璃材质。Desktop 与 Wallpaper 提供当前主题封面的就绪通知，供宿主协调启动与首屏显示。
- WallpaperMedia 支持宿主提供的 landscape 场景图层，按需渲染森林、草原与星空，使用同源或 Blob 素材。图片图标衬底默认透明，避免圆角边缘出现浅色光圈，支持令牌指定衬底色。
- WallpaperMedia 的图片模式支持昼夜封面与同图夜色，换图期间保留已显示图片，解码完成后淡入，失败保留原图，尊重减少动态效果偏好。
- **多语言**：内置简体中文与英文文案，`ConfigProvider` 切换语言或覆盖任意文案。
- **无障碍**：键盘操作、焦点管理与 ARIA 语义，测试中包含 axe 语义检查。
- **与宿主解耦**：组件不发请求、不读写浏览器存储、不依赖全局对象，数据、权限与保存由使用方注入。
- **依赖少**：React 19 为 peer 依赖，运行时依赖只有 `lucide-react`（图标）。

窗口内部可用 `WindowPageTabs` 将页面导航放到当前窗口的标题栏。它与 `PageTabs` 共用受控选择、关闭、排序和键盘交互。

## 使用

### 通过 npm 安装

```sh
pnpm add @xyzos/desk-ui
# 或 npm install @xyzos/desk-ui
```

在应用入口显式引入一次样式表，再按需导入组件：

```tsx
import '@xyzos/desk-ui/styles.css';
import { Button, Workspace } from '@xyzos/desk-ui';

export function App() {
  return (
    <Workspace>
      <Button variant="primary">保存</Button>
    </Workspace>
  );
}
```

### 通过 git 子模块直接使用源码（pnpm 工作区）

```sh
git submodule add https://github.com/xyzphp/desk-ui.git vendor/desk-ui
```

```yaml
# pnpm-workspace.yaml
packages:
  - vendor/desk-ui/packages/*
```

```json
{ "dependencies": { "@xyzos/desk-ui": "workspace:*" } }
```

以源码方式在工作区内使用时，引入一次 `@xyzos/desk-ui` 即自动带上样式。

更多用法、全部组件与示例见[文档站](https://xyzphp.github.io/desk-ui/)和 [packages/ui](packages/ui/README.md)。

## 浏览器支持

需要支持 CSS 级联层（`@layer`）与容器查询的现代浏览器。浮层优先使用 Popover API，不支持的环境就地显示。

背景滤镜不可用时，玻璃表面与内层控件使用协调的主题底色和文字。系统减少透明度、增加对比度与减少动画偏好实时生效。宿主可用 `useVisualEffectsPreferences()` 读取这些状态并提供按需引导。Windows 的相关入口为 Win+U → 辅助功能 → 视觉效果。

## 仓库结构

| 目录 | 内容 |
|---|---|
| [packages/ui](packages/ui/README.md) | 组件库 `@xyzos/desk-ui` |
| [apps/docs](apps/docs/README.md) | 组件文档站（静态单页应用，部署在 GitHub Pages） |
| `scripts/` | 代码质量检查（行长、色值、已抽取文案） |
| `.changeset/` | 版本与变更说明 |

## 开发

需要 Node 22.18+（或 24.11+）与 pnpm（版本见 `package.json` 的 `packageManager`，可用 `corepack enable` 启用）。

```sh
pnpm install
pnpm dev:docs        # 启动文档站
pnpm check           # 类型检查、lint、测试、元数据测试与两个构建
```

| 命令 | 作用 |
|---|---|
| `pnpm typecheck` / `pnpm lint` / `pnpm format:check` | 静态检查 |
| `pnpm test` | 组件测试（Vitest + Testing Library + axe 语义检查） |
| `pnpm test:metadata` | 文档站搜索元数据抽取测试 |
| `pnpm build:ui` | 构建组件库到 `packages/ui/dist` |
| `pnpm build:docs` | 构建文档站到 `apps/docs/dist` |
| `pnpm changeset` | 为组件库改动添加版本说明 |

推送到 `main` 后，`CI` 工作流运行全部检查，`Docs` 工作流自动部署文档站。

## 发布

版本由 [Changesets](https://github.com/changesets/changesets) 管理，包名为 `@xyzos/desk-ui`。发布通过 GitHub Actions 的 `Release` 工作流执行（产出 ESM、类型声明、独立样式表与来源证明）。

## 参与贡献

贡献约定见 [CONTRIBUTING.md](CONTRIBUTING.md)，安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。

## 许可证与第三方说明

- **本仓库**：[MIT](LICENSE)。动态壁纸场景及其图片素材为 AI 生成，随组件库以同一许可证提供。
- **内置照片壁纸**：以 CC0 1.0 发布，取自 Wikimedia Commons 收录的 Unsplash 作品，已裁剪压缩：[Purple peak](https://commons.wikimedia.org/wiki/File:Purple_peak_(Unsplash).jpg)（Esaias Tan）、[Hazy mountaintops at dusk](https://commons.wikimedia.org/wiki/File:Hazy_mountaintops_at_dusk_(Unsplash).jpg)（Fré Sonneveld）、[Lofoten, Norway](https://commons.wikimedia.org/wiki/File:Lofoten,_Norway_(Unsplash).jpg)（Johannes Groll）、[Sunset over a sea in Flø](https://commons.wikimedia.org/wiki/File:Sunset_over_a_sea_in_Fl%C3%B8_(Unsplash).jpg)（Janko Ferlič）。
- **图标依赖**：矢量图标使用 [Lucide](https://lucide.dev/)（`lucide-react`，[ISC License](https://github.com/lucide-icons/lucide/blob/main/LICENSE)；其中部分图标衍生自 [Feather Icons](https://feathericons.com/)，MIT License，Copyright (c) 2013-present Cole Bemis）。
- **设计参考**：部分表单选择与层次细节参考了 [Naive UI](https://www.naiveui.com/)（MIT License）的视觉风格，未引入其代码或依赖。
