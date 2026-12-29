---
name: add-plugin
description: Recipe for adding a feature, tool or block to Lipikit. Use when adding or changing anything that appears in the editor.
---

1. Read ARCHITECTURE.md ("Plugin model") and DESIGN.md ("Behaviour").
2. Core: `packages/core/src/plugins/<name>/` with `extension.ts`, `tools.ts`,
   `index.ts` (a `definePlugin`) and tests. No React here.
3. Content rules it needs go in `packages/core/src/content/`, and the sanitizer
   in `packages/server` must allow exactly what the plugin writes, with a test.
4. Messages: add the key to both `en` and `bn`.
5. React UI (dialog, panel, bubble menu) goes in
   `packages/react/src/plugins/<name>/`, styled only with tokens.
6. Add it to the presets that should have it.
7. Update FEATURES.md and the docs, run `pnpm verify`, add a changeset.
