---
'@xyzos/desk-ui': patch
---

Improve cross-browser compatibility for refractive glass: fall back to Chromium UA detection when embedded WebViews expose empty or custom `userAgentData.brands`, add CSS specular rim and hover rainbow glow fallbacks for non-Chromium browsers, reset refractive tokens under reduced-transparency/high-contrast/forced-colors modes, and add missing `-webkit-backdrop-filter` prefixes.
