# Changelog

Every release and its notes: [GitHub Releases](https://github.com/almamun2b/lipikit/releases). They are
written from the commits; this file keeps only the first one, which came before that.

## 0.1.0

The first release: a rich text editor for React, for any website as `<lipikit-editor>`, and a headless core.

**Writing**

- Text formatting, lists, tables, links, pictures, video, sound, code, callouts, collapsible sections,
  footnotes, anchors and a table of contents.
- A toolbar, menubar, `/` menu, `@` mentions, `:` emoji and right-click menu, all made of tool names you choose.
- Autosave with drafts, find and replace, a character limit, focus mode, and editing a text in place.
- Text from Word, Google Docs and other editors arrives clean.
- Pictures can be cropped, rotated and mirrored, and are uploaded by a function of yours.

**Making it yours**

- The editor takes the colours of your site, for light and dark apart, and every part has a token of its own.
- Your own tools, blocks, windows, menu entries, icons, words and components, through the API that the
  built-in features use.
- English and Bengali, right to left, high contrast, and a keyboard way to everything.

**On the server**

- `@lipikit/server`: a sanitizer with the same rules as the editor, plain text, reading time, and helpers for
  published pages.

**Plugins**

- Comments, track changes, real-time collaboration, an AI assistant for your own model, Word files, Markdown,
  math, and pages with printing.
