---
slug: /from-tinymce
title: Coming from TinyMCE
description: 'Move from TinyMCE to Lipikit: what each TinyMCE option, plugin and API call is called here, and how to bring old HTML along.'
keywords: [TinyMCE alternative, migrate from TinyMCE, open source rich text editor]
---

The ideas are the same: a toolbar written as a string, plugins, and HTML in and out. This page says what your
TinyMCE setup is called here.

```js title="TinyMCE"
tinymce.init({
  selector: '#body',
  toolbar: 'undo redo | blocks | bold italic | link image | stamp',
  menubar: true,
  setup: (editor) => {
    editor.ui.registry.addButton('stamp', {
      text: 'Date',
      onAction: () => editor.insertContent(new Date().toDateString()),
    });
  },
});
```

```tsx title="Lipikit"
import { definePlugin, defineTool, LipikitEditor } from 'lipikit';

const stamp = definePlugin({
  name: 'stamp',
  tools: [
    defineTool({
      id: 'stamp',
      label: 'Date',
      icon: 'date',
      run: ({ editor }) => editor.commands.insertContent(new Date().toDateString()),
    }),
  ],
});

<LipikitEditor
  name="body"
  toolbar="undo redo | block | bold italic | link image | stamp"
  menubar
  plugins={[stamp]}
/>;
```

Without React, use [`<lipikit-editor>`](../frameworks/html.md) in place of the `<textarea>`. It sends its text with
the form in the same way.

## Options

| TinyMCE                                     | Lipikit                                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `toolbar`, `menubar`, `contextmenu`         | [`toolbar`, `menubar`, `contextMenu`](../customise/toolbar.md)                              |
| `quickbars_selection_toolbar`               | there from the start; `bubbleMenus={false}` hides it                                        |
| `plugins`                                   | everything is in; `exclude` leaves out, `plugins` adds                                      |
| `height`, `max_height`, `autoresize`        | grows by itself; [tokens](../customise/theming.md) `editor-min-height`, `editor-max-height` |
| `skin`, `content_css`                       | [`theme`](../customise/theming.md) and CSS variables                                        |
| `inline: true`                              | `inline`                                                                                    |
| `readonly`                                  | `editable={false}`                                                                          |
| `placeholder`                               | `placeholder`                                                                               |
| `language`, `directionality`                | [`locale`, `dir`](../customise/languages.md)                                                |
| `block_formats`                             | `content.headingLevels`                                                                     |
| `font_family_formats`                       | `content.fonts`                                                                             |
| `font_size_formats`                         | `content.fontSize`: `min`, `max`, `presets`                                                 |
| `color_map`, `custom_colors`                | `content.textColors`, `content.highlightColors`, `content.customColors`                     |
| `valid_elements`, `extended_valid_elements` | a [plugin](../customise/build-a-feature.md) says what a text may hold                       |
| `images_upload_handler`                     | [`adapters.media.upload`](../guides/media.md)                                               |
| `file_picker_callback`                      | [`toolOptions` and `insertMedia`](../guides/media.md#your-media-library)                    |
| `elementpath`, `statusbar`, `wordcount`     | [`statusBar`](../guides/writing-tools.md)                                                   |
| `autosave_*`                                | [`autosave`](../guides/writing-tools.md#autosave), `warnOnLeave`                            |

## Plugins

| TinyMCE                               | Lipikit                                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Lists, Link, Image, Media, Table      | built in                                                                                                           |
| Code, Search and Replace, Fullscreen  | built in: `source`, `find`, `fullscreen`                                                                           |
| Emoticons, Character Map, Accordion   | built in: `emoji`, `characters`, `details`                                                                         |
| Table of Contents, Footnotes, Anchor  | built in: `toc`, `footnote`, `anchor`                                                                              |
| Accessibility Checker, Format Painter | built in: `check`, `painter`                                                                                       |
| Mentions, Templates                   | [mentions](../guides/writing-tools.md#mentions), `templates()`                                                     |
| PowerPaste                            | pasting from Word and Google Docs is cleaned from the start                                                        |
| Comments, Suggested Edits             | [comments](../plugin-packages/comments.md), [track changes](../plugin-packages/track-changes.md)                   |
| Import and Export to Word, PDF        | [Word](../plugin-packages/word.md), [page view](../plugin-packages/pages.md)                                       |
| Markdown, Math, AI Assistant          | [Markdown](../plugin-packages/markdown.md), [formulas](../plugin-packages/math.md), [AI](../plugin-packages/ai.md) |
| Spell Checker                         | the browser’s own, with the `spellcheck` tool                                                                      |

## Calls

| TinyMCE                        | Lipikit                                                                  |
| ------------------------------ | ------------------------------------------------------------------------ |
| `editor.getContent()`          | `ref.current.getHTML()`, or `onChange`                                   |
| `editor.setContent(html)`      | `ref.current.setContent(html)`                                           |
| `editor.insertContent(html)`   | `editor.commands.insertContent(…)`                                       |
| `editor.execCommand('Bold')`   | `editor.chain().focus().toggleBold().run()`                              |
| `editor.on('change', …)`       | `onChange`, or `editor.on('update', …)`                                  |
| `editor.windowManager.open(…)` | `ui.openDialog('form', …)`, or [your own](../customise/recipes.md)       |
| `ui.registry.addButton`        | `defineTool`                                                             |
| `ui.registry.addToggleButton`  | `defineTool` with `isActive`                                             |
| `ui.registry.addMenuButton`    | `defineTool` with `options`                                              |
| `ui.registry.addAutocompleter` | [mentions](../guides/writing-tools.md#mentions), with your own character |

`editor` is a [TipTap editor](https://tiptap.dev/docs/editor/api/editor), so its commands work too.

## Your old texts

Lipikit keeps only what it knows. Most HTML of TinyMCE opens as it was, but look at these first:

- **Pictures**: `<img>` becomes a figure of its own. A link around a picture is dropped.
- **Addresses with `http:`**: add `http` to `content.media.protocols` to keep such pictures.
- **Classes and `style`** of your own are dropped, unless a [plugin](../customise/build-a-feature.md) reads them.
- **`<div>`** around text becomes a paragraph.

Try it on a copy of your data before you save anything over it:

```ts
import { createKit, createLipikitEditor, storedHTML } from 'lipikit/core';

const kit = createKit();

/** What a text would look like after it was opened and saved once. Runs in a browser. */
export function opened(html: string) {
  const editor = createLipikitEditor({ kit, content: html });
  const after = storedHTML(kit.content, editor);
  editor.destroy();
  return after;
}
```

Compare the texts, for example with `htmlToText` from `lipikit/server`, and look at those that lost words.
