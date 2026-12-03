---
"@xyzos/desk-ui": minor
---

Add the clear glass material through `cardStyle="clear"` on Desktop, DesktopCard, and DesktopCardToolbar. Its theme-aware low-tint surfaces use lighter blur, directional rims, and pointer tilt. Shell panels and lock screens inherit the selected material, with reduced-transparency, increased-contrast, reduced-motion, and forced-color fallbacks. Cards and toolbars expose their resolved inherited material through `data-card-material`.

Clear wallpaper-facing surfaces use white primary text, pale secondary text, and a soft dark glyph shadow in both themes. Light mode uses a 12% white tint and dark mode uses a 12% dark tint, with 6px backdrop blur. Subtle borders, pointer highlights, and inset reflections preserve a thin glass edge. Filled controls, paper notes, and opaque cards restore the theme foreground through `--ds-theme-text` and `--ds-theme-text-2`. Dense shell panels use theme foregrounds over their stronger theme tint. The clear field token provides local input backing. Reduced transparency, increased contrast, unsupported backdrop filters, and forced colors provide readable fallback surfaces.
