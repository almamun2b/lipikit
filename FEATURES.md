# Features

What the editor does today, by topic. Status: ⬜ planned · 🟨 in progress · ✅ done (with the test
that proves it). Keep this table honest: a feature is ✅ only when a test covers it.

What is known not to work, and ideas for later, are in
[docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md). A test is named by its file, or by the words
its name begins with.

## Text

| Feature                                                          | Status | Proven by                                     |
| ---------------------------------------------------------------- | ------ | --------------------------------------------- |
| Bold, italic, underline, strikethrough                           | ✅     | e2e `bold, italic…`                           |
| Inline code, subscript, superscript                              | ✅     | e2e `inline code, subscript…`                 |
| Text colour and highlight: theme swatches and custom colour      | ✅     | e2e `text and highlight…`; `controls.test`    |
| Font family (bundled, configured and device fonts) and font size | ✅     | `controls.test` (device font list not tested) |
| Change case (upper, lower, title, sentence)                      | ✅     | `text.test`; e2e                              |
| Copy formatting (format painter)                                 | ✅     | e2e `formatting is copied…`                   |
| Clear formatting (keeps links and headings)                      | ✅     | `text.test`; e2e                              |
| Smart typography                                                 | ✅     | e2e `typed dashes…`                           |

## Blocks and paragraphs

| Feature                                                          | Status | Proven by                                                              |
| ---------------------------------------------------------------- | ------ | ---------------------------------------------------------------------- |
| Paragraph, intro (lede), headings 1–4                            | ✅     | e2e `a line turns into…`; `blocks.test`                                |
| Bulleted, numbered and task lists, with list styles per level    | ✅     | e2e `lists take…`; `lists.test`                                        |
| Indent and outdent, Backspace to step back                       | ✅     | e2e `indent moves…`                                                    |
| Align left, centre, right, justify                               | ✅     | e2e `text is aligned…`                                                 |
| Line height, text direction (LTR/RTL)                            | ✅     | e2e `line height…`                                                     |
| Quote, callout, code block with highlighting and language picker | ✅     | e2e `quote, callout…`; `bubble.test`, `code-block.test`, `server.test` |
| Divider                                                          | ✅     | e2e `quote, callout…`                                                  |
| Move block up/down, drag handle                                  | ✅     | `blocks.test`; e2e `a block is dragged…`                               |
| Editor without the drag handle (`dragHandle={false}`)            | ✅     | `kit.test`, `element.test`; e2e `without the grip…`                    |
| Collapsible sections                                             | ✅     | `outline.test`; e2e `a section is made…`                               |

## Tables

| Feature                                                | Status | Proven by                                               |
| ------------------------------------------------------ | ------ | ------------------------------------------------------- |
| Tables: size grid, rows, columns, merge, split, header | ✅     | `controls.test`, `bubble.test`; e2e `a table is drawn…` |
| Table cell colour and alignment, table looks           | ✅     | e2e `a cell gets a colour…`                             |
| Table column widths, by choice and by dragging         | ✅     | e2e `a column is widened…`                              |
| Right-click menu in tables and links                   | ✅     | e2e `menus.spec`                                        |

## Media and links

| Feature                                                                  | Status | Proven by                                                              |
| ------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------------- |
| Link dialog: words, title, new window, address completion                | ✅     | e2e `a link gets…`; `link.test`                                        |
| Link card: open, copy, change, remove; Ctrl/⌘ + click                    | ✅     | e2e `a link shows…`, `Ctrl+click…`                                     |
| Image, video, audio: from device, library or web address                 | ✅     | e2e `media.spec`, `customisation.spec`; `dialogs.test`, `replace.test` |
| Files of the device without any setup, marked until they are stored      | ✅     | `uploads.test`; e2e `without uploads…`                                 |
| A saved address your rules refuse is told to the author                  | ✅     | `uploads.test`                                                         |
| A form stores waiting files before it is sent                            | ✅     | e2e `a form with a waiting file…`, `element.spec`                      |
| YouTube and Vimeo embeds                                                 | ✅     | `content.test`; e2e `video pages become…`                              |
| More embed providers, opt-in                                             | ✅     | `embeds.test`                                                          |
| Paste and drop files; upload now or on save                              | ✅     | paste, on save: `uploads.test`; drop: e2e                              |
| Resize (corners, sides, fields, lock), align, caption, alt text, replace | ✅     | `bubble.test`; e2e `a picture is sized…`                               |
| A picture can be marked as decoration only                               | ✅     | `bubble.test`, server tests; accessibility check                       |
| Three uploads at a time; cancelled when the block is removed             | ✅     | `uploads.test`                                                         |
| Image crop, rotate and mirror                                            | ✅     | `image-edit.test`; e2e `a picture is cropped…`                         |

## Long documents

| Feature                                          | Status | Proven by                                    |
| ------------------------------------------------ | ------ | -------------------------------------------- |
| Table of contents that follows the headings      | ✅     | `outline.test`; e2e `outline.spec`           |
| Footnotes, numbered, with their list             | ✅     | `outline.test`; e2e `a footnote is added…`   |
| Anchors                                          | ✅     | `outline.test`; e2e `an anchor gets a name…` |
| Templates of your own                            | ✅     | `outline.test`                               |
| Page breaks, page view, print and PDF            | ✅     | `pages.test`; e2e `plugins.spec`             |
| `.docx` import and export                        | ✅     | `docx.test`; e2e `plugins.spec`              |
| Paste from Word and Google Docs                  | ✅     | `office.test`; e2e `a list from Word…`       |
| Math formulas (`@lipikit/plugin-math`)           | ✅     | `math.test`; e2e `plugins.spec`              |
| Markdown in and out (`@lipikit/plugin-markdown`) | ✅     | `markdown.test`; e2e `plugins.spec`          |

## Writing together

| Feature                                                                  | Status | Proven by                                      |
| ------------------------------------------------------------------------ | ------ | ---------------------------------------------- |
| Comments and replies (`@lipikit/plugin-comments`)                        | ✅     | `comments.test`; e2e `collaboration.spec`      |
| Track changes: suggest, accept, reject (`@lipikit/plugin-track-changes`) | ✅     | `track.test`; e2e `collaboration.spec`         |
| Real-time collaboration with Yjs                                         | ✅     | `collaboration.test`; e2e `collaboration.spec` |
| Who is here, and the connection                                          | ✅     | `collaboration.test`; e2e `collaboration.spec` |
| AI assistant with your own model                                         | ✅     | `ai.test`; e2e `collaboration.spec`            |

## Working in the editor

| Feature                                                                   | Status | Proven by                                                                |
| ------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------ |
| Toolbar with overflow `+` menu and split buttons                          | ✅     | `LipikitEditor.test`, `split.test`; e2e                                  |
| Keyboard toolbar: one tab stop, arrows follow LTR and RTL                 | ✅     | e2e `the toolbar is one tab stop…`                                       |
| `Alt+F10` to the toolbar, Escape back                                     | ✅     | e2e `Alt+F10 goes…`                                                      |
| `/` block menu                                                            | ✅     | e2e `the / menu adds…`                                                   |
| Bubble menus: text, table, code, media                                    | ✅     | e2e `selected words…`; `bubble.test`                                     |
| Menubar, your own menus                                                   | ✅     | `Menubar.test`; e2e `menus.spec`                                         |
| Keyboard shortcut help                                                    | ✅     | `ShortcutsDialog.test`; e2e `Ctrl+/…`                                    |
| Special characters and emoji pickers                                      | ✅     | `dialogs.test`, `symbols.test`; e2e                                      |
| `:` emoji by name                                                         | ✅     | e2e `: and two letters…`                                                 |
| Mentions, several characters                                              | ✅     | `mention.test`, `server.test`; e2e `@ lists people…`                     |
| Date and time                                                             | ✅     | `date-time.test`; e2e `the date is written…`                             |
| Hidden characters                                                         | ✅     | e2e `hidden characters…`                                                 |
| Find and replace                                                          | ✅     | `find-replace.test`, `LipikitRoot.test`; e2e                             |
| Source code view                                                          | ✅     | `LipikitEditor.test`; e2e                                                |
| Preview                                                                   | ✅     | `LipikitEditor.test`; e2e                                                |
| Accessibility check                                                       | ✅     | `a11y.test`, `dialogs.test`; e2e                                         |
| Spell check toggle                                                        | ✅     | e2e `spell check…`                                                       |
| Undo, redo, word count and reading time                                   | ✅     | e2e `undo and redo…`; `LipikitEditor.test`                               |
| Status line: element path, counts, your own items                         | ✅     | `path.test`, `status-line.test`, `LipikitStatusBar.test`; `visual.spec`  |
| Character limit, shown and kept                                           | ✅     | `status-line.test`, `LipikitStatusBar.test`                              |
| Autosave, draft restore                                                   | ✅     | `autosave.test`, `use-autosave.test`; e2e `a draft…`                     |
| Saving goes on beside an undecided draft, and after a failure             | ✅     | `use-autosave.test`, `autosave.test`                                     |
| Try again after a failed save, from the status bar                        | ✅     | `use-autosave.test`                                                      |
| Asks before leaving with unsaved text (`warnOnLeave`)                     | ✅     | `use-leave-warning.test`; e2e `leaving with changes…`                    |
| Clean paste from other pages; long paste keeps its place                  | ✅     | `paste.test`; e2e `colours of another page…`, `a long article…`          |
| Full screen                                                               | ✅     | `LipikitEditor.test`; e2e                                                |
| Focus mode; editing in place (`inline`)                                   | ✅     | e2e `the focus mode…`, `an editor in place…`                             |
| Typing stays quick in long documents (work is done for the changed block) | ✅     | `counts.test`, `output.test`; timed by hand in Chromium, 2000 paragraphs |

## Platform

| Feature                                                                    | Status | Proven by                                    |
| -------------------------------------------------------------------------- | ------ | -------------------------------------------- |
| Plugin, tool and block API                                                 | ✅     | `kit.test`, `LipikitEditor.test`             |
| Configurable toolbar, presets, shortcuts                                   | ✅     | `kit.test`                                   |
| Options of your own in any ▾ list and the `/` menu; your own media library | ✅     | `kit.test`; e2e `customisation.spec`         |
| Design tokens, light/dark/auto, `classNames`, `unstyled`                   | ✅     | `LipikitEditor.test`; e2e axe, `visual.spec` |
| The site's own colours, light and dark apart, and a colour for every part  | ✅     | `theme.test`; `theme.spec`                   |
| High contrast, by choice or by the system                                  | ✅     | e2e `high contrast reaches 7:1`              |
| Corners by `theme.radius` or a class                                       | ✅     | e2e `the corners follow…`                    |
| Replaceable icons, components and messages (`en`, `bn`)                    | ✅     | `LipikitEditor.test`, `kit.test`             |
| Server sanitizer sharing the editor's content rules                        | ✅     | `server.test`, `contract.test`               |
| The reader's text without suggestions and comment marks (`publishable`)    | ✅     | `server.test`                                |
| `<lipikit-editor>` custom element and CDN bundle                           | ✅     | `element.test`; e2e `element.spec`           |
| One-install `lipikit` package                                              | ✅     | `pnpm smoke`                                 |
| Examples: Vite, Next.js, Vue, plain HTML                                   | ✅     | e2e `examples.spec`, `vue.spec`              |
| Recipes for your own tools, windows and blocks (`examples/custom-tools`)   | ✅     | `product-card.test`; e2e `custom-tools.spec` |
| Demos with code to copy, and a playground that writes the theme for you    | ✅     | e2e `docs.spec`                              |
| Works under a policy that forbids inline styles (CSP)                      | ✅     | e2e `security-policy.spec`                   |
| Stable API (1.0)                                                           | ⬜     |                                              |
