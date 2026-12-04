---
'@xyzos/desk-ui': minor
---

DesktopCard 新增 overlay 外观，提供薄白底、20px 背景模糊、白色文字和渐隐边缘高光。公共 ds-frosted-overlay 类支持同材质侧栏，输入控件使用主题前景，并适配无背景滤镜、减少透明度、增加对比度与强制颜色。

默认和显式 frosted 桌面卡片、时钟、卡片便签及工具条共用该轻毛玻璃材质。纸张便签和实色面板使用各自主题前景，材质切换保留内容节点与折叠状态。

Desktop、独立卡片及工具条在浅色主题统一使用毛玻璃，液态与通透玻璃在暗色生效。宿主保留原材质偏好，切回暗色恢复。新增 resolveDesktopCardStyle 与 useDesktop().dark 供主题选项显示有效值。

DesktopCard 新增 tilt，毛玻璃和 overlay 可开启鼠标倾斜。导出 useDesktopCardTilt，独立表面可设置最大角度。SegmentedControl 的选项支持 disabled，沿用原生禁用和键盘行为。
