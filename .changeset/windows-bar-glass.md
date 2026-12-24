---
"@xyzos/desk-ui": patch
---

修复打包后部分玻璃没有模糊：`-webkit-backdrop-filter` 统一写在 `backdrop-filter` 前面，压缩样式时不再丢掉标准写法。菜单栏、弹层、通知、对话框、锁屏和图片预览等恢复模糊，样式检查会拦截写反的顺序。

Windows 样式的顶栏 `ds-glass-bar` 与任务栏共用底板和模糊，并加上下沿亮边、内侧斜面和投影，液态玻璃更明显。

`ds-glass-surface` 加上 `data-liquid-panel` 后，使用与桌面小组件相同的通透材质和分段取色，所在容器滚动后重新取色。
