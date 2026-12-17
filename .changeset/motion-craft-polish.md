---
'@xyzos/desk-ui': minor
---

系统性增强界面交互微动效体系：
- 升级 `useSlidingIndicator` 为前缘先发、后缘滞后的液态弹性滑块过渡并修复同帧 `MutationObserver` 自取消问题，覆盖 `SegmentedControl`（含胶囊形态 `overlay`）、`Tabs`、`NavSidebar` 与 `CommandPalette` 选项跟随，补充按钮微按压反馈。
- 为 `Window` 新增 `origin` 与 `minimizeTarget`（`WindowMotionOrigin`）支持图标/Dock 原位 FLIP 展开、最小化回缩与最大化平滑过渡，同步完善 `Popover`、`StartMenu`、`Modal`、`TabPanel` 与 `ImagePreview` 的锚点弹簧与方向滑动过渡。
- 新增 `usePointerSpotlight` 公共 Hook 并接入 `AppCard` 实现鼠标聚光灯交互；扩展 `useDesktopCardTilt` 输出前景视差偏移变量，提升 `DesktopCard` 与 `DesktopWidgetFrame` 的轻 3D 视差层次。
- 新增语义边缘流光样式（`Motion.css`），仅在 `MessageComposer`、`AIToolbar` 与加载中的 `InputGroup`（AI 优化）等活跃运转态显示。
- 新增 `RollingNumber` 与 `useValueReel` 滚轮翻牌能力并接入 `ClockCard`、`ExpiringValue` 与 `Statistic`；升级 `Switch` 果冻弹性拉伸、`RangeSlider` / `RangeInput` 液态放大拇指、`CopyButton` 勾选弹入、`Stepper` 进度连线生长、`Toast` 弹簧入场、`NotificationCenter` 叠卡交错入场、`PasswordInput` 明文微解晰，以及 `LockScreen` / `EmptyState` 轻模糊定格入场。所有动效均严格遵循 `prefers-reduced-motion` 与 `forced-colors`。
