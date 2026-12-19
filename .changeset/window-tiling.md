---
"@xyzos/desk-ui": minor
---

Window、WindowTitlebar 和 WindowControls 新增可选的分屏方向与布局菜单，支持四向半屏、四角分屏和还原。导出 windowTiles 供宿主校验方向。细化 macOS 标题栏的红黄绿按钮与悬停图形。

窗口预先启用位置和尺寸过渡，最大化、分屏和还原时平滑衔接，遵循减少动态效果设置。

Window 的 minimizeTarget 支持动态读取图标位置。macOS Dock 样式下，窗口逐帧向图标弧形收拢，动画结束后隐藏，还原时反向展开。
