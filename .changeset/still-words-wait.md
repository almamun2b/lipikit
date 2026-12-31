---
'@lipikit/core': minor
'@lipikit/react': patch
'@lipikit/plugin-comments': patch
'@lipikit/plugin-ai': patch
---

Pictures inside pasted text and Word files follow `content.media`: a type or size the rules refuse is
refused there too, and a GIF stays a GIF. A list of `content.media.fileTypes` of your own replaces the default one, so it can also be shorter. The link, picture, accessibility and source windows, comments
and the assistant write in the right place when someone else changes the text meanwhile; the source
view changes only the blocks you changed. New for plugins: `placesIn` and `openSource`. `className` is kept on an `unstyled` editor.
