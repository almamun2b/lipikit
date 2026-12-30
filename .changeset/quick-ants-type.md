---
'@lipikit/core': minor
'@lipikit/react': patch
---

Typing in a long document is much quicker: the saved HTML, the word count, the table of contents,
footnotes and upload checks are worked out again only for the block that changed, and the React
component no longer reads the whole document on every render. `textCounts(editor)` gives the words
and characters.
