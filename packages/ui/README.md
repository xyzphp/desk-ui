# @xyzos/desk-ui

React 19 + TypeScript 组件库，覆盖后台应用的表单、数据与反馈组件，以及浏览器桌面的壳层：窗口、Dock、菜单栏、桌面图标、锁屏、通知中心等。

A React 19 + TypeScript component library for admin apps and browser desktops: forms, data display, feedback, plus a desktop shell (windows, Dock, menu bar, desktop icons, lock screen, notification center).

## 安装

```sh
pnpm add @xyzos/desk-ui
# 或 npm install @xyzos/desk-ui
```

`react` 与 `react-dom` 19 为 peer 依赖。也可以把 `desk-ui` 仓库作为 git 子模块纳入 pnpm 工作区以源码方式引用，步骤见[仓库说明](../../README.md#使用)。

## 使用

通过 npm 安装构建产物时，在应用入口引入一次 `@xyzos/desk-ui/styles.css`，再按需导入组件：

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

- 以源码方式在同工作区使用时，入口 `src/index.ts` 已自动引入样式；以构建产物（`dist/` / npm 包）使用时，需要显式 `import '@xyzos/desk-ui/styles.css'`。该样式表也可以直接用 `<link>` 引用（例如 iframe 中的页面），壁纸图片位于同级的 `assets/`，按需加载。
- 列表、文档类页面放进 `Workspace`，它提供字体、底色、公共滚动条和容器查询上下文。
- 默认文案为简体中文，通过 `ConfigProvider` 切换语言或覆盖文案；组件的 `labels` 与显式文字属性优先。
- 周期刷新和临时值可复用 `CountdownProgress` 与 `ExpiringValue`，由宿主注入时钟、有效期和复制操作。`Modal.titlebarPlatform` 可使用宿主当前 Windows / macOS 标题栏。
- 使用 Vitest 测试时，可在 `setupFiles` 中加入 `@xyzos/desk-ui/test-setup`，它补齐 jsdom 缺少的 Popover API 并启用 jest-dom 断言。

## 设计约定

- 组件不发请求、不读写浏览器存储、不依赖全局宿主对象；数据、权限、保存与生命周期由使用方通过属性与回调注入。
- 样式位于 CSS 层 `@layer ds`，类名前缀 `ds-`，主题由设计令牌（CSS 变量）控制，支持浅色、深色与高对比度。
- 可见文字不小于 `12px`；交互组件提供键盘操作、焦点管理与无障碍名称。
- 运行时依赖只有 `lucide-react`（图标）。

## 目录

```text
src/
├── index.ts      # 公共导出，同时引入样式
├── styles/       # 设计令牌、根容器与全局样式
├── foundation/   # 共享 hook、图标、浮层定位、文案与格式化
├── primitives/   # 按钮、输入、选择器、日期时间、反馈等基础组件
├── layout/       # 面板、表格、分页、标签页、树、日历等布局与数据组件
├── domain/       # 上传、图片预览与裁剪、Markdown 编辑与渲染、消息、权限树、AI 工具
└── shell/        # 桌面壳：桌面、窗口、Dock、菜单栏、弹窗、锁屏、通知中心、壁纸
```

全部组件的示例与属性说明见[组件文档站](https://xyzphp.github.io/desk-ui/)（源码在 `apps/docs`）。

## 开发

在仓库根目录执行：

```sh
pnpm install
pnpm --filter @xyzos/desk-ui test        # Vitest
pnpm --filter @xyzos/desk-ui typecheck
pnpm --filter @xyzos/desk-ui build       # 产出 dist/
```

测试文件与组件同目录（`*.test.tsx`，Vitest + Testing Library）。

## 许可证与第三方说明

- **组件库**：MIT，见 [LICENSE](LICENSE)。
- **内置照片壁纸**：以 CC0 1.0 发布，取自 Wikimedia Commons 收录的 Unsplash 作品，已裁剪压缩：[Purple peak](https://commons.wikimedia.org/wiki/File:Purple_peak_(Unsplash).jpg)（Esaias Tan）、[Hazy mountaintops at dusk](https://commons.wikimedia.org/wiki/File:Hazy_mountaintops_at_dusk_(Unsplash).jpg)（Fré Sonneveld）、[Lofoten, Norway](https://commons.wikimedia.org/wiki/File:Lofoten,_Norway_(Unsplash).jpg)（Johannes Groll）、[Sunset over a sea in Flø](https://commons.wikimedia.org/wiki/File:Sunset_over_a_sea_in_Fl%C3%B8_(Unsplash).jpg)（Janko Ferlič）。
- **图标依赖**：矢量图标使用 [Lucide](https://lucide.dev/)（`lucide-react`，ISC License；部分图标衍生自 Feather Icons，MIT License，Copyright (c) 2013-present Cole Bemis），作为常规运行时依赖安装，不内联进库产物。
- **设计参考**：部分表单与选择器细节参考了 Naive UI（MIT License）的轻量视觉层次，未引入其源码或依赖。
