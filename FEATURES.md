# Features

Status: ⬜ planned · 🟨 in progress · ✅ done (with the test that proves it).
Keep this table honest: a feature is ✅ only when a test covers it.

## 0.1 — parity with the source editor, fully customisable

### Text

| Feature                                                          | Status | Test                                       |
| ---------------------------------------------------------------- | ------ | ------------------------------------------ |
| Bold, italic, underline, strikethrough                           | ✅     | e2e `bold, italic…`                        |
| Inline code, subscript, superscript                              | ✅     | e2e `inline code, subscript…`              |
| Text colour and highlight: theme swatches and custom colour      | ✅     | e2e `text and highlight…`; `parts.test`    |
| Font family (bundled, configured and device fonts) and font size | ✅     | `parts.test` (device font list not tested) |
| Change case (upper, lower, title, sentence)                      | ✅     | `editing.test`; e2e                        |
| Copy formatting (format painter)                                 | ✅     | e2e `formatting is copied…`                |
| Clear formatting (keeps links and headings)                      | ✅     | `editing.test`; e2e                        |
| Smart typography                                                 | ✅     | e2e `typed dashes…`                        |

### Blocks and paragraphs

| Feature                                                          | Status | Test                                               |
| ---------------------------------------------------------------- | ------ | -------------------------------------------------- |
| Paragraph, intro (lede), headings 1–4                            | ✅     | e2e `a line turns into…`; `editing.test`           |
| Bulleted, numbered and task lists, with list styles per level    | ✅     | e2e `lists take…`                                  |
| Indent and outdent, Backspace to step back                       | ✅     | e2e `indent moves…`                                |
| Align left, centre, right, justify                               | ✅     | e2e `text is aligned…`                             |
| Line height, text direction (LTR/RTL)                            | ✅     | e2e `line height…`                                 |
| Quote, callout, code block with highlighting and language picker | ✅     | e2e `quote, callout…`; `parts.test`, `server.test` |
| Divider                                                          | ✅     | e2e `quote, callout…`                              |
| Move block up/down, drag handle                                  | ✅     | `editing.test`; e2e `a block is dragged…`          |
| Tables: size grid, rows, columns, merge, split, header           | ✅     | `parts.test`; e2e `a table is drawn…`              |

### Media and links

| Feature                                                                  | Status | Test                                              |
| ------------------------------------------------------------------------ | ------ | ------------------------------------------------- |
| Link dialog: words, title, new window, address completion                | ✅     | e2e `a link gets…`                                |
| Image, video, audio: from device, library or web address                 | ✅     | e2e `media.spec`, `own.spec`; `parts.test`        |
| Files of the device without any setup, marked until they are stored      | ✅     | `uploads.test`; e2e `without uploads…`            |
| A form stores waiting files before it is sent                            | ✅     | e2e `a form with a waiting file…`, `element.spec` |
| YouTube and Vimeo embeds                                                 | ✅     | `content.test`; e2e `video pages become…`         |
| Paste and drop files; upload now or on save                              | ✅     | paste, on save: `uploads.test`; drop: e2e         |
| Resize (corners, sides, fields, lock), align, caption, alt text, replace | ✅     | `parts.test`; e2e `a picture is sized…`           |

### Working with the document

| Feature                                                   | Status | Test                                              |
| --------------------------------------------------------- | ------ | ------------------------------------------------- |
| Toolbar with overflow `+` menu and split buttons          | ✅     | `LipikitEditor.test`, `split.test`; e2e           |
| Keyboard toolbar: one tab stop, arrows follow LTR and RTL | ✅     | e2e `the toolbar is one tab stop…`                |
| `/` block menu                                            | ✅     | e2e `the / menu adds…`                            |
| Bubble menus: text, table, code, media                    | ✅     | e2e `selected words…`; `parts.test`               |
| Special characters and emoji pickers                      | ✅     | `parts.test`; e2e                                 |
| Find and replace                                          | ✅     | `editing.test`; e2e                               |
| Source code view                                          | ✅     | `LipikitEditor.test`; e2e                         |
| Preview                                                   | ✅     | `LipikitEditor.test`; e2e                         |
| Accessibility check                                       | ✅     | `parts.test`; e2e                                 |
| Full screen                                               | ✅     | `LipikitEditor.test`; e2e                         |
| Spell check toggle                                        | ✅     | e2e `spell check…`                                |
| Undo, redo, word count and reading time                   | ✅     | e2e `undo and redo…`; `LipikitEditor.test`        |
| Clean paste from other pages; long paste keeps its place  | ✅     | e2e `colours of another page…`, `a long article…` |

### Platform

| Feature                                                                    | Status | Test                                         |
| -------------------------------------------------------------------------- | ------ | -------------------------------------------- |
| Plugin, tool and block API                                                 | ✅     | `kit.test`, `LipikitEditor.test`             |
| Configurable toolbar, presets, shortcuts                                   | ✅     | `kit.test`                                   |
| Options of your own in any ▾ list and the `/` menu; your own media library | ✅     | `kit.test`; e2e `own.spec`                   |
| Corners by `theme.radius` or a class                                       | ✅     | e2e `the corners follow…`                    |
| Design tokens, light/dark/auto, `classNames`, `unstyled`                   | ✅     | `LipikitEditor.test`; e2e axe, `visual.spec` |
| Replaceable icons, components and messages (`en`, `bn`)                    | ✅     | `LipikitEditor.test`, `kit.test`             |
| Server sanitizer sharing the editor's content rules                        | ✅     | `server.test`                                |
| `<lipikit-editor>` custom element and CDN bundle                           | ✅     | `element.test`; e2e `element.spec`           |
| One-install `lipikit` package                                              | ✅     | `pnpm smoke`                                 |
| Examples: Vite, Next.js, Vue, plain HTML                                   | ✅     | e2e `examples.spec`, `vue.spec`              |

## 0.2 — editor suite

| Feature                                           | Status | Test                                                 |
| ------------------------------------------------- | ------ | ---------------------------------------------------- |
| Status line: element path, counts, your own items | ✅     | `writing.test`, `features.test`; `visual.spec`       |
| Character limit, shown and kept                   | ✅     | `writing.test`, `features.test`                      |
| Autosave, draft restore                           | ✅     | `autosave.test`, `features.test`; e2e `a draft…`     |
| Mentions, several characters                      | ✅     | `writing.test`, `server.test`; e2e `@ lists people…` |
| `:` emoji by name                                 | ✅     | e2e `: and two letters…`                             |
| Date and time                                     | ✅     | `writing.test`; e2e `the date is written…`           |
| Hidden characters                                 | ✅     | e2e `hidden characters…`                             |
| Keyboard shortcut help                            | ✅     | `features.test`; e2e `Ctrl+/…`                       |
| Menubar, your own menus                           | ✅     | `features.test`; e2e `menus.spec`                    |
| Right-click menu in tables and links              | ✅     | e2e `menus.spec`                                     |
| Table cell colour and alignment, table looks      | ✅     | e2e `a cell gets a colour…`                          |
| Table column widths, by choice and by dragging    | ✅     | e2e `a column is widened…`                           |
| Image crop, rotate and mirror                     | ✅     | `image-edit.test`; e2e `a picture is cropped…`       |
| More embed providers, opt-in                      | ✅     | `embeds.test`                                        |
| Table of contents that follows the headings       | ✅     | `outline.test`; e2e `outline.spec`                   |
| Footnotes, numbered, with their list              | ✅     | `outline.test`; e2e `a footnote is added…`           |
| Anchors                                           | ✅     | `outline.test`; e2e `an anchor gets a name…`         |
| Collapsible sections                              | ✅     | `outline.test`; e2e `a section is made…`             |
| Templates of your own                             | ✅     | `outline.test`                                       |
| Paste from Word and Google Docs                   | ✅     | `office.test`; e2e `a list from Word…`               |
| Math formulas (`@lipikit/plugin-math`)            | ✅     | `math.test`; e2e `plugins.spec`                      |
| Markdown in and out (`@lipikit/plugin-markdown`)  | ✅     | `markdown.test`; e2e `plugins.spec`                  |

## 0.3 — documents

| Feature                               | Status | Proven by                        |
| ------------------------------------- | ------ | -------------------------------- |
| Page breaks, page view, print and PDF | ✅     | `pages.test`; e2e `plugins.spec` |
| `.docx` import and export             | ✅     | `docx.test`; e2e `plugins.spec`  |

## 0.4 — collaboration

| Feature                                           | Status | Proven by                                 |
| ------------------------------------------------- | ------ | ----------------------------------------- |
| Comments and replies (`@lipikit/plugin-comments`) | ✅     | `comments.test`; e2e `together.spec`      |
| Real-time collaboration with Yjs                  | ✅     | `collaboration.test`; e2e `together.spec` |
| Who is here, and the connection                   | ✅     | `collaboration.test`; e2e `together.spec` |
| AI assistant with your own model                  | ✅     | `ai.test`; e2e `together.spec`            |

## 0.5 → 1.0

| Feature                                                                   | Status | Proven by                                                                |
| ------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------ |
| Track changes: suggest, accept, reject (`@lipikit/plugin-track-changes`)  | ✅     | `track.test`; e2e `together.spec`                                        |
| Typing stays quick in long documents (work is done for the changed block) | ✅     | `counts.test`, `output.test`; timed by hand in Chromium, 2000 paragraphs |
| Link card: open, copy, change, remove; Ctrl/⌘ + click                     | ✅     | e2e `a link shows…`, `Ctrl+click…`                                       |
| Focus mode; editing in place (`inline`)                                   | ✅     | e2e `the focus mode…`, `an editor in place…`                             |
| High contrast, by choice or by the system                                 | ✅     | e2e `high contrast reaches 7:1`                                          |
| Asks before leaving with unsaved text (`warnOnLeave`)                     | ✅     | `features.test`; e2e `leaving with changes…`                             |
| `Alt+F10` to the toolbar, Escape back                                     | ✅     | e2e `Alt+F10 goes…`                                                      |
| Stable API (1.0)                                                          | ⬜     |                                                                          |
