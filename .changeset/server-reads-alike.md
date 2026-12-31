---
'@lipikit/server': minor
'@lipikit/core': minor
---

- `<i>` and `<strike>` become `<em>` and `<s>`, as in the editor, instead of being removed.
- `data-mediaid`, your id of a stored file, stays on the figure.
- `readingMinutes` counts as the status line does, and `htmlToText` keeps a space after the title of
  a collapsible section.
- `resizeMedia` finds a picture whose address holds `&`.
- `validateDocument` answers instead of throwing for a document that is nested very deeply or holds
  odd values.
