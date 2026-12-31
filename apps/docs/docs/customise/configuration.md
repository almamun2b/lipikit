---
slug: /configuration
title: Configuration
description: 'Every option of the Lipikit editor component: presets, toolbar, plugins, content rules, adapters, theme, language and more.'
keywords: [editor options, rich text editor configuration, LipikitEditor props]
---

Everything has a default: `<LipikitEditor />` works as it is. The [API pages](../api/index.md) give
the exact types.

## The text

| Prop           | What it does                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------- |
| `defaultValue` | HTML to start with; the editor keeps the text                                                           |
| `value`        | HTML you keep yourself                                                                                  |
| `onChange`     | receives the HTML, `""` when nothing is written                                                         |
| `warnOnLeave`  | [asks before the page is left](../guides/writing-tools.md#before-the-page-is-left) with unsaved changes |
| `editable`     | `false` shows the text without the tools                                                                |
| `name`         | posts the HTML with the surrounding form                                                                |
| `label`        | the accessible name of the editor                                                                       |
| `placeholder`  | shown while the text is empty                                                                           |
| `autoFocus`    | puts the cursor in the editor when it opens                                                             |
| `onChangeJSON` | receives the document as JSON                                                                           |
| `ref`          | a handle: read and set the text, focus, open things                                                     |

## What it offers

| Prop          | What it does                                                       |
| ------------- | ------------------------------------------------------------------ |
| `preset`      | `minimal`, `basic`, `blog`, `document` or `full` (default)         |
| `toolbar`     | [tool names](./toolbar.md) in a string or rows, or `false`         |
| `moreMenu`    | tools kept in the `+` menu, or `false`                             |
| `menubar`     | `true`, `false` or your own menus                                  |
| `contextMenu` | `true`, `false` or your own right-click menu                       |
| `bubbleMenus` | `false` hides the menus over the selection, tables and media       |
| `dragHandle`  | `false` hides the grip beside a block that drags it up or down     |
| `statusBar`   | [items of the status line](../guides/writing-tools.md), or `false` |
| `shortcuts`   | new keys per tool, or `false` to remove them                       |
| `autosave`    | [drafts and saving](../guides/writing-tools.md#autosave)           |

## Extending it

| Prop          | What it does                                                  |
| ------------- | ------------------------------------------------------------- |
| `plugins`     | [your plugins](./plugins.md); the same name replaces built-in |
| `exclude`     | built-in plugins to leave out                                 |
| `extensions`  | extra TipTap extensions                                       |
| `adapters`    | your upload, library, preview, mention and storage services   |
| `toolOptions` | options of your own in the ▾ list of a tool, by its name      |
| `content`     | [content rules](./content-rules.md), shared with the server   |
| `dialogs`     | your own windows                                              |
| `controls`    | your own toolbar controls                                     |
| `panels`      | your own menu panels                                          |

## Look and language

| Prop         | What it does                                                  |
| ------------ | ------------------------------------------------------------- |
| `theme`      | [light and dark, colours, design tokens](./theming.md)        |
| `classNames` | your class on any part                                        |
| `inline`     | [edits in place](./theming.md#edit-in-place), without a frame |
| `unstyled`   | leaves out the built-in class names                           |
| `icons`      | replaces any icon                                             |
| `components` | replaces the button and other parts                           |
| `locale`     | `en`, `bn`, or one you give messages for                      |
| `messages`   | your texts over the built-in ones                             |
