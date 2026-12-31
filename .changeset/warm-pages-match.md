---
'@lipikit/themes': minor
'@lipikit/react': minor
'@lipikit/core': minor
'@lipikit/plugin-collaboration': minor
---

The editor takes the colours of your site. Set `--lipikit-background`, `--lipikit-foreground`,
`--lipikit-primary` and `--lipikit-border` on `:root` and `.dark`, or `theme.colors` with a colour for
light and one for dark, and every panel, border and button follows. Each part has a token of its own,
token names are typed, and text on your colours is black or white, whichever reads better. The
nearest `.dark` or `.light` counts, and an editor on a page without a colour scheme keeps its colours
when Vite rewrites the CSS.
