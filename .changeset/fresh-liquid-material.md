---
"@xyzos/desk-ui": patch
---

Refine liquid glass with thinner theme-aware fills, directional inner reflections, and pointer-local card highlights. Text-heavy shell panels use a stronger backdrop filter. Fullscreen lock surfaces use a single translucent veil. Respect reduced transparency and increased contrast preferences alongside the existing reduced-motion behavior.

Wallpaper-facing liquid surfaces use white primary text, pale secondary text, and a soft dark glyph shadow in both themes. Filled controls, paper notes, selected options, and dense shell panels use their theme foregrounds. Add `--ds-liquid-glass-text-shadow`, mapped through the shared card and shell surfaces, with readable accessibility and unsupported-filter fallbacks.
