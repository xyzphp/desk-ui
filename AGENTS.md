# 协作规则（智能体）

- 先读 [README](README.md) 与 [CONTRIBUTING](CONTRIBUTING.md)，组件约定以 CONTRIBUTING 为准。
- 依赖方向：`apps/docs → packages/ui`，组件库不得引用文档站。
- 改组件时，同一改动里同步维护导出、文档站页面、测试和 changeset。
- `apps/docs` 是组件库的可运行交互演示，不是独立的静态样例。主站桌面能力涉及公共组件时，文档站必须复用同一组件和状态模型，保持工作模式、Pad / 手机布局、分页、拖拽、应用组、手势与键盘行为一致。允许替换业务数据和文案，不允许为文档站复制一套只改变外观的实现。发现两端行为不一致时，优先补公共组件能力，再同步两端和对应文档。
- UI 调整必须在文档站 1:1 复刻为可操作能力。交付前逐项核对分页指示器、左右滑动、长按拖拽、应用组、触屏手势、键盘操作、主题切换、响应式断点、焦点和错误反馈，不得以静态截图或简化占位代替。
- 基础自检：`pnpm typecheck`、`pnpm lint`、`pnpm format:check`、`pnpm build:ui`、`pnpm build:docs`。如实报告运行过的命令及结果；未在真实浏览器中检查的外观与交互要明确说明。
- 不提交 `node_modules`、`dist`、密钥或任何运行配置；不手工编辑 `pnpm-lock.yaml`。
- 发布（`changeset version` / `changeset publish`）只由手动触发的 `Release` 工作流执行，不在本地发布，也不在日常推送 `main` 时自动发 npm；日常组件改动附带 `.changeset/*.md` 累积，统一在明确打 Release 时发布。
- 本仓库可能作为 git 子模块被其他工作区引用：在那种检出里按上层工作区的说明安装依赖与运行检查，不在子模块目录单独执行 `pnpm install`。
- 公开仓库：不提交任何下游项目的业务文案、业务标识、内部地址或私有路径；示例与测试数据使用中性内容和 `example.com`。
- `I18N_CLEAN`、色值白名单等质量规则只在 `scripts/check-quality.mjs` 维护；样式硬性规则（字号档位、圆角令牌、色值、`!important`）的实现只在 `scripts/style-rules.mjs` 维护，说明见 CONTRIBUTING「样式硬性规则」。
