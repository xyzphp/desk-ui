---
"@xyzos/desk-ui": minor
---

Add the radius tier tokens `--ds-radius-xs`, `--ds-radius-lg`, `--ds-radius-xl`, and `--ds-radius-xxl` next to the existing `sm` and `md`, the `--ds-highlight`, `--ds-glass-ink`, and `--ds-glass-ink-soft` color tokens, and color tokens for the rain wallpaper. All tiers follow `--ds-radius-scale`.

Component styles now use only the font size scale 12 / 13 / 14 / 16 / 18 / 20 / 24 / 28px (32 / 36px for display figures such as clocks) and the radius tokens, so a few sizes shift slightly: off-scale sizes such as 15, 17, 21–23, and 25–26px move to the nearest tier (for example headings 15px → 16px, titles 22px → 20px and 26px → 24px, app card names 15px → 14px), and pixel radii round to the nearest tier (the scrollbar thumb now uses `--ds-radius-md`). Lock screen and glass panel tints now share `--ds-glass-ink`, which slightly changes a few dark tints. `<small>` text keeps a 12px minimum.

`scripts/style-rules.mjs` exports the font size, radius, color, and `!important` checks that `pnpm lint` runs, so workspaces that include desk-ui as a submodule can reuse the same rules.
