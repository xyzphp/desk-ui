---
'@xyzos/desk-ui': patch
---

增强工作模式切换与后台布局过场动效基元：
- 为 `useSlidingIndicator` 新增 `initialSelector`，为 `SegmentedControl` 新增 `initialValue`，支持跨视图重新挂载控件时让弹性滑块从上一选项无缝滑入当前项。
- 为 `AdminLayout` 新增 `entering` 属性与错峰入场过渡，切入管理后台时保持顶栏中间区域稳定，背景、侧栏、标题与页签依次落位。
- 为 `Window` 补充悬浮模式与 `embedded` 嵌入模式互切时的无变形 GPU FLIP 过渡（悬浮 → 嵌入采用裁切展开，嵌入 → 悬浮采用等比缩放与阻尼偏移），避免文字拉伸并防止切回悬浮时误重播打开动画；全部过渡遵循 `prefers-reduced-motion`。
