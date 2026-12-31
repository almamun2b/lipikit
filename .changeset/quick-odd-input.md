---
'@lipikit/core': patch
'@lipikit/server': patch
---

The sanitizer no longer takes minutes for a font name made of very many spaces, which someone could use to keep a server busy. `withHeadingIds` is quick with thousands of headings that have the same words.
