---
"@xyzos/desk-ui": patch
---

Fix indeterminate `Progress` bar animation: lift keyframes out of `@layer ds`, use a continuous sweep, and slow (instead of freezing) progress indicators under `prefers-reduced-motion`.
