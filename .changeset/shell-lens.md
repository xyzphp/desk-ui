---
"@xyzos/desk-ui": minor
---

Dock、开始菜单、glass 弹层、锁屏账号卡片和白字玻璃卡片与小组件统一为同一种液态玻璃：边缘弯折背景，并共用左上到右下的高光与阴影。右键菜单、通知和排序面板只统一高光与阴影。`useGlassRefraction` 新增 `attached`，悬浮面板设为 false 后，在屏幕外挂载也会弯折全部边缘。移除未使用的 `--ds-refraction-blur-strong` 令牌。
