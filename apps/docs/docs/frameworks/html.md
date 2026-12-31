---
title: Plain HTML (CDN)
description: 'Add a rich text editor to any HTML page with the lipikit-editor web component from a CDN. No build step and no framework.'
keywords: [HTML text editor, web component editor, CDN rich text editor]
---

No build step is needed. The script below registers `<lipikit-editor>`.

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@lipikit/element/dist/cdn/lipikit-editor.css"
/>
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@lipikit/element/dist/cdn/lipikit-editor.js"
></script>

<form method="post" action="/posts">
  <lipikit-editor name="body" preset="blog" label="Body" required>
    <p>Hello</p>
  </lipikit-editor>
  <button>Publish</button>
</form>
```

In production, pin a version: `@lipikit/element@<version>/dist/cdn/…`.

It behaves like a `<textarea>`: the form sends it, `required` is checked and reset brings back the
first text.

## Attributes

| Attribute                               |                                                       |
| --------------------------------------- | ----------------------------------------------------- |
| `preset`, `toolbar`, `locale`           | what the editor offers; `toolbar="false"` hides it    |
| `theme`                                 | `light`, `dark` or `auto`                             |
| `label`, `placeholder`, `dir`, `lang`   | the text field                                        |
| `name`, `value`, `required`, `readonly` | as on a `<textarea>`                                  |
| `menubar`                               | shows the row of menus; `"false"` hides it            |
| `contextmenu-tools`                     | the editor’s right-click menu; `"false"` turns it off |
| `statusbar`                             | `"false"` hides it, or names its items                |
| `bubble-menus`                          | `"false"` hides them                                  |
| `drag-handle`                           | `"false"` hides the grip that drags a block           |
| `autosave`                              | a key: keeps a draft in the browser                   |
| `inline`                                | edits in place, without a frame                       |
| `warn-on-leave`                         | asks before the page is left with unsaved changes     |
| `unstyled`                              | no Lipikit classes                                    |

The first text comes from the `value` attribute, a `<template>` child, or the HTML inside the
element. Use `<template>` when the text must not flash on screen before the editor appears.

## From script

```html
<script type="module">
  const editor = document.querySelector('lipikit-editor');

  editor.addEventListener('input', () => console.log(editor.value));
  editor.addEventListener('lipikit-ready', () => editor.focus());

  // Everything the React component takes, for what an attribute cannot say.
  editor.options = {
    adapters: {
      media: {
        upload: async (file) => {
          const body = new FormData();
          body.append('file', file);
          const response = await fetch('/upload', { method: 'POST', body });
          if (!response.ok) throw new Error('The server refused the file.');
          return { src: (await response.json()).url };
        },
      },
    },
  };
</script>
```

A tool or a block of your own needs no build step either. The file also exports `definePlugin`, `defineTool`,
`Node`, `Mark` and `Extension`:

```html
<script type="module">
  import {
    definePlugin,
    defineTool,
  } from 'https://cdn.jsdelivr.net/npm/@lipikit/element/dist/cdn/lipikit-editor.js';

  const mine = definePlugin({
    name: 'mine',
    tools: [
      defineTool({
        id: 'team',
        label: 'Signature',
        icon: 'team',
        run: ({ editor }) => editor.commands.insertContent({ type: 'text', text: '— The team' }),
      }),
    ],
  });

  document.querySelector('lipikit-editor').options = {
    plugins: [mine],
    toolbar: 'bold italic | link team',
    icons: { team: '✍️' },
  };
</script>
```

[`examples/vanilla-html`](https://github.com/almamun2b/lipikit/tree/main/examples/vanilla-html) is a whole page with
a mark and a `<dialog>`.

`toolOptions` and `insertMedia` work here too, so a library of yours needs no framework:

```html
<script type="module">
  import { insertMedia } from 'https://cdn.jsdelivr.net/npm/@lipikit/element/dist/cdn/lipikit-editor.js';

  document.querySelector('lipikit-editor').options = {
    toolOptions: {
      image: [
        {
          id: 'library',
          label: 'From our media',
          icon: 'library',
          run: async ({ editor }) => {
            const file = await openMyLibrary(); // a <dialog> of your own
            if (file) insertMedia(editor, 'image', { src: file.url, alt: file.description });
          },
        },
      ],
    },
  };
</script>
```

| Member                             |                                               |
| ---------------------------------- | --------------------------------------------- |
| `value`                            | the HTML; setting it does not fire `input`    |
| `options`                          | everything else the React component takes     |
| `editor`                           | the TipTap editor, once ready                 |
| `focus()`, `uploadPending()`       |                                               |
| `markSaved()`                      | the text is stored as it is now               |
| `input`, `change`, `lipikit-ready` | events; `change` fires when the field is left |
