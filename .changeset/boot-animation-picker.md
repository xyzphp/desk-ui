---
'@xyzos/desk-ui': minor
---

新增浅 / 深色自适应的启动加载动画组件 `BootAnimationMark` 与缩略选择器 `BootAnimationPicker`：
- 在 `tokens.css` 补充浅 / 深色 `--ds-boot-*` 明亮底板令牌，提供 `.ds-boot-surface` 与七套纯 CSS 特效（`windows`、`orbital`、`aurora`、`prism`、`ripple`、`cube` 2×2×2 魔方、`cube3` 3×3×3 魔方），跟随当前主题与强调色且不依赖外部图片。
- 新增 `BootAnimationPicker` 实时缩略预览网格及中英文默认文案，完整遵循 `prefers-reduced-motion` 与 `forced-colors`。
