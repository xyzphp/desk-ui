# 贡献指南

## 开发前

- 先在文档站和现有组件里查找能复用的基础件、主题令牌与表单 / 焦点 hook，不创建第二套按钮、输入、选中态或下拉外观。
- 新组件需要明确的使用场景：同一模式在多个页面重复出现，或属于通用基础件。业务专用的组件不进入组件库。

## 组件约定

- 组件不发请求、不读写浏览器存储、不依赖全局宿主对象，不包含业务文案和业务标识；数据、权限、保存与生命周期由使用方通过属性和回调注入。
- 样式：类名使用 `ds-` 前缀，规则放在 `@layer ds`，颜色与尺寸引用 `styles/tokens.css` 中的令牌；不使用 `!important`，不提高选择器权重。
- 可见文字只用字号档位且不小于 `12px`（见下文「样式硬性规则」）；支持浅色、深色与高对比度；声明了 ARIA 角色就实现对应的键盘操作与焦点管理。
- 默认文案放在 `foundation/locale.ts`，中英文同步补齐，组件通过 `useLabels` 读取并合并局部覆盖；`scripts/check-quality.mjs` 的 `I18N_CLEAN` 范围内不得出现中文字面量。
- 用户文本只经 React 默认转义渲染；不使用未经审查的 `dangerouslySetInnerHTML`，不把不可信 URL 或事件属性放进 DOM。
- 代码质量：渲染期不写 ref；同一逻辑出现第二处就抽成 hook；事件监听必须清理；单行不超过 160 字符。

## 样式硬性规则

`pnpm lint` 运行 `scripts/check-quality.mjs`，违规即失败。规则实现在 `scripts/style-rules.mjs`，以子模块引用本仓库的工作区可以导入同一份实现，测试为 `scripts/style-rules.test.mjs`（`pnpm test:scripts`）。

- **字号**只用档位 12 / 13 / 14 / 16 / 18 / 20 / 24 / 28px；32 / 36px 仅用于时钟、头像首字等展示数字。不低于 12px，不用 `em`、`rem`、百分比或 `smaller` 等关键字。`calc()` / `clamp()` 中的每个 `px` 值、`var()` 的回退值、`font` 简写和内联 `fontSize` 同样检查。
- **圆角**只用 `--ds-radius-xs` / `sm` / `md` / `lg` / `xl` / `xxl`（默认 4 / 7 / 9 / 12 / 16 / 20px，随 `--ds-radius-scale` 缩放）或 `--radius`；另可用 `0`、百分比和 `999px` 胶囊。内联写成 `borderRadius: 'var(--ds-radius-md)'`。
- **颜色**只在 `styles/tokens.css` 定义，其他样式与代码引用令牌；半透明用 `color-mix(in srgb, var(--令牌) N%, transparent)`，黑白分别用 `--ds-shade` / `--ds-highlight`。色板预设、导出底色等数据常量确需字面色值时，在 `check-quality.mjs` 的白名单登记并注明原因。
- **不用 `!important`**，样式表与代码字符串都检查。
- **带前缀的模糊写在前面**：先 `-webkit-backdrop-filter`，后 `backdrop-filter`。顺序反了，压缩样式时标准写法会被删掉，Chromium 不再显示模糊。

```css
/* 错误 */
.ds-meta { font-size: 11px; border-radius: 8px; color: #666; }

/* 正确 */
.ds-meta { font-size: 12px; border-radius: var(--ds-radius-sm); color: var(--text-2); }
```

## 兼容性

- 组件库既以 npm 包形态准备发布，也可能被其他项目以 git 子模块方式纳入它们的 pnpm 工作区、直接使用源码。公共导出（`src/index.ts`）、属性名、CSS 类名前缀与令牌变量名都视为公开接口。
- 不兼容的改动在 changeset 里升 minor（`0.x` 期间），并写明使用方需要怎么改；能提供过渡写法时先保留一个版本。
- 新增文案键、令牌或导出时同步文档站，不要求使用方阅读源码才能升级。

## 同一个改动里要一起维护

- 组件源码、导出（`src/index.ts`）、类型与样式入口。
- 文档站对应页面：示例（`code` 与 `render` 写法一致）、属性表、无障碍说明；新页面在 `apps/docs/src/registry.ts` 登记。
- 有实际风险的行为测试：受控 / 非受控、禁用、取消、清理、输入法等按组件适用范围覆盖。
- 一个 changeset（`pnpm changeset`），写明面向使用者的变化。
- 新增依赖要说明用途与许可证；版本精确锁定（`.npmrc` 已设置 `save-exact`），锁文件由 pnpm 维护，不手工编辑。

## 文档站部署

推送到 `main` 后，`Docs` 工作流自动构建并部署文档站到 GitHub Pages（<https://xyzphp.github.io/desk-ui/>），`CI` 工作流同时运行全部检查。构建与部署是两个 job；部署失败需要重试时，可以只重跑失败的 `deploy` job，或触发一次新的运行（`Docs` → Run workflow），不要重跑整个运行：那样会再上传一份 `github-pages` 产物，部署步骤会因产物重复而失败。

## 提交前

```sh
pnpm check
pnpm format:check
```

`format:check` 只检查工具配置与构建脚本；组件源码由 ESLint、类型检查和行长检查约束，新文件按 `.prettierrc.json` 整理。jsdom 中的 axe 检查关闭了颜色对比度规则，视觉与对比度需要在真实浏览器中确认。

文本文件通过 `.gitattributes` 统一使用 LF 换行，与 Prettier 配置保持一致。已有 Windows 工作区出现换行告警时，可对告警文件执行 `pnpm format <文件路径>` 后重新检查。
