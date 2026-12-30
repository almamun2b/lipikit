---
'@lipikit/plugin-ai': patch
'@lipikit/plugin-collaboration': patch
'@lipikit/plugin-docx': patch
'@lipikit/plugin-markdown': patch
'@lipikit/plugin-math': patch
'@lipikit/plugin-pages': patch
'@lipikit/plugin-track-changes': patch
---

- AI: an answer that begins with bold, slanted or code words goes on in the line, and several
  selected cells are no longer replaced with one text.
- Collaboration: a comment thread that is not whole no longer stops the list.
- Markdown: names and addresses of files with brackets are escaped, and a `colspan` of 0 no longer
  stops the export.
- Markdown, Word: closing the editor while a file is read does nothing.
- Track changes: rejecting a change of formatting brings back only what the editor could have
  written.
- Markdown, math, pages: changed options reach the editor.
