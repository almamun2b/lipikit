# Features

Status: ⬜ planned · 🟨 in progress · ✅ done (with the test that proves it).
Keep this table honest: a feature is ✅ only when a test covers it.

## 0.1 — parity with the source editor, fully customisable

### Text

| Feature                                                          | Status | Test                                       |
| ---------------------------------------------------------------- | ------ | ------------------------------------------ |
| Bold, italic, underline, strikethrough                           | ✅     | e2e `bold, italic…`                        |
| Inline code, subscript, superscript                              | 🟨     |                                            |
| Text colour and highlight: theme swatches and custom colour      | ✅     | e2e `text and highlight…`; `parts.test`    |
| Font family (bundled, configured and device fonts) and font size | ✅     | `parts.test` (device font list not tested) |
| Change case (upper, lower, title, sentence)                      | ✅     | `editing.test`; e2e                        |
| Copy formatting (format painter)                                 | ✅     | e2e `formatting is copied…`                |
| Clear formatting (keeps links and headings)                      | ✅     | `editing.test`; e2e                        |
| Smart typography                                                 | 🟨     |                                            |

### Blocks and paragraphs

| Feature                                                          | Status | Test                                              |
| ---------------------------------------------------------------- | ------ | ------------------------------------------------- |
| Paragraph, intro (lede), headings 1–4                            | 🟨     | kept in stored HTML: `editing.test`               |
| Bulleted, numbered and task lists, with list styles per level    | ✅     | e2e `lists take…`                                 |
| Indent and outdent, Backspace to step back                       | ✅     | e2e `indent moves…`                               |
| Align left, centre, right, justify                               | ✅     | e2e `text is aligned…`                            |
| Line height, text direction (LTR/RTL)                            | ✅     | e2e `line height…`                                |
| Quote, callout, code block with highlighting and language picker | 🟨     | picker: `parts.test`; highlighting: `server.test` |
| Divider                                                          | 🟨     |                                                   |
| Move block up/down, drag handle                                  | 🟨     | move: `editing.test`; drag handle untested        |
| Tables: size grid, rows, columns, merge, split, header           | ✅     | `parts.test`; e2e `a table is drawn…`             |

### Media and links

| Feature                                                                  | Status | Test                                                             |
| ------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------- |
| Link dialog: words, title, new window, address completion                | ✅     | e2e `a link gets…`                                               |
| Image, video, audio: from device, library or web address                 | 🟨     | `uploads.test`, `parts.test`                                     |
| YouTube and Vimeo embeds                                                 | 🟨     | `content.test`                                                   |
| Paste and drop files; upload now or on save                              | 🟨     | paste: `uploads.test`; drop untested                             |
| Resize (corners, sides, fields, lock), align, caption, alt text, replace | 🟨     | fields, caption, replace: `parts.test`, e2e; drag grips untested |

### Working with the document

| Feature                                                   | Status | Test                                              |
| --------------------------------------------------------- | ------ | ------------------------------------------------- |
| Toolbar with overflow `+` menu and split buttons          | ✅     | `KolomEditor.test`, `split.test`; e2e             |
| Keyboard toolbar: one tab stop, arrows follow LTR and RTL | ✅     | e2e `the toolbar is one tab stop…`                |
| `/` block menu                                            | 🟨     | e2e (full screen test)                            |
| Bubble menus: text, table, code, media                    | 🟨     | table, code, media: e2e; text menu untested       |
| Special characters and emoji pickers                      | ✅     | `parts.test`; e2e                                 |
| Find and replace                                          | ✅     | `editing.test`; e2e                               |
| Source code view                                          | ✅     | `KolomEditor.test`; e2e                           |
| Preview                                                   | ✅     | `KolomEditor.test`; e2e                           |
| Accessibility check                                       | ✅     | `parts.test`; e2e                                 |
| Full screen                                               | ✅     | `KolomEditor.test`; e2e                           |
| Spell check toggle                                        | 🟨     |                                                   |
| Undo, redo, word count and reading time                   | 🟨     | word count: `KolomEditor.test`                    |
| Clean paste from other pages; long paste keeps its place  | ✅     | e2e `colours of another page…`, `a long article…` |

### Platform

| Feature                                                  | Status | Test                                       |
| -------------------------------------------------------- | ------ | ------------------------------------------ |
| Plugin, tool and block API                               | ✅     | `kit.test`, `KolomEditor.test`             |
| Configurable toolbar, presets, shortcuts                 | ✅     | `kit.test`                                 |
| Design tokens, light/dark/auto, `classNames`, `unstyled` | 🟨     | `KolomEditor.test`; e2e axe in both themes |
| Replaceable icons, components and messages (`en`, `bn`)  | 🟨     | `KolomEditor.test`, `kit.test`             |
| Server sanitizer sharing the editor's content rules      | ✅     | `server.test`                              |
| `<kolom-editor>` custom element and CDN bundle           | ✅     | `element.test`; e2e `element.spec`         |
| One-install `kolom` package                              | ✅     | `pnpm smoke`                               |
| Examples: Vite, Next.js, Vue, plain HTML                 | 🟨     | built in CI; e2e `vue.spec`                |

## 0.2 — editor suite

⬜ Menubar · context menu · status bar path · autosave and draft restore ·
character limit · Markdown in/out · Word/Google Docs paste cleanup · templates ·
date/time · anchor · table of contents · footnotes · details/accordion · math ·
mentions · `:` emoji · invisible characters · table properties and column resize ·
image crop/rotate · more embed providers · shortcut help

## 0.3 — documents

⬜ `.docx` import and export · print/PDF · page view (A4/Letter, margins,
header/footer, page breaks)

## 0.4 — collaboration

⬜ Comments · real-time collaboration (Yjs) · AI assistant

## 0.5 → 1.0

⬜ Track changes · performance · API stabilisation
