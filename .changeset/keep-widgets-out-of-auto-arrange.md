---
"@xyzos/desk-ui": patch
---

Exclude desktop grid widgets (`kind: 'widget'`) from automatic icon arrangement in `DesktopIconGrid`: widgets retain their explicit coordinates and remain freely movable while icons compactly arrange around occupied widget cells. Use `object-fit: cover` for non-transparent `AppIcon` image tiles so square and photographic icons fill the 22% squircle cleanly.
