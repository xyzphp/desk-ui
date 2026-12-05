---
"@xyzos/desk-ui": minor
---

Menus, popovers, context menus and tooltips now respect an optional floating safe area. Pages embedded under host chrome can set `--ds-floating-safe-top`, `--ds-floating-safe-right`, `--ds-floating-safe-bottom` and `--ds-floating-safe-left` on the root element; floating panels flip and clamp inside the remaining viewport instead of opening underneath host menu bars or card rails. Unset variables keep the previous 8px viewport clamp.
