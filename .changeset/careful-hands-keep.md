---
'@lipikit/core': minor
'@lipikit/react': minor
'@lipikit/server': minor
'@lipikit/themes': minor
'@lipikit/plugin-ai': minor
'@lipikit/plugin-comments': minor
'@lipikit/plugin-collaboration': patch
'@lipikit/plugin-docx': patch
'@lipikit/plugin-markdown': patch
'@lipikit/plugin-track-changes': patch
---

Nothing written is lost by a slip:

- A window with changes asks before it closes, and selecting out of it with the mouse keeps it open.
- Enter that ends a composed word (Bengali and other keyboards) no longer sends a form.
- A dropped file that can't be added no longer opens in place of the page.
- Errors stay on screen until they are closed.
- HTML of other editors keeps its pictures, captions, players and links with addresses of the same
  site. `content.media.protocols` can allow `http` for old texts.

The AI assistant shows its answer while it is written, can be stopped and asked again, changes only
the paragraph with the cursor when nothing is selected, and keeps the formatting with
`format: 'html'`.

Comments are asked about before they are deleted, leave no mark when they could not be saved, fit a
phone, and can be written in a text that is read only with `whileReadOnly`.

The shortcuts of added plugins now work. Embedded players given as JSON are checked against the
content rules, by the editor and by `validateDocument`.
