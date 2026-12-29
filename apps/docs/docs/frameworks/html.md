---
title: Plain HTML (CDN)
---

No build step is needed. The script below registers `<kolom-editor>`.

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@kolom-editor/element/dist/cdn/kolom-editor.css"
/>
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@kolom-editor/element/dist/cdn/kolom-editor.js"
></script>

<form method="post" action="/posts">
  <kolom-editor name="body" preset="blog" label="Body" required>
    <p>Hello</p>
  </kolom-editor>
  <button>Publish</button>
</form>
```

In production, pin a version: `@kolom-editor/element@<version>/dist/cdn/…`.

It behaves like a `<textarea>`: the form sends it, `required` is checked and reset brings back the
first text.

## Attributes

| Attribute                               |                                                    |
| --------------------------------------- | -------------------------------------------------- |
| `preset`, `toolbar`, `locale`           | what the editor offers; `toolbar="false"` hides it |
| `theme`                                 | `light`, `dark` or `auto`                          |
| `label`, `placeholder`, `dir`, `lang`   | the text field                                     |
| `name`, `value`, `required`, `readonly` | as on a `<textarea>`                               |
| `statusbar`                             | `"false"` hides it, or names its items             |
| `bubble-menus`                          | `"false"` hides them                               |
| `autosave`                              | a key: keeps a draft in the browser                |
| `unstyled`                              | no Kolom classes                                   |

The first text comes from the `value` attribute, a `<template>` child, or the HTML inside the
element. Use `<template>` when the text must not flash on screen before the editor appears.

## From script

```html
<script type="module">
  const editor = document.querySelector('kolom-editor');

  editor.addEventListener('input', () => console.log(editor.value));
  editor.addEventListener('kolom-ready', () => editor.focus());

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

| Member                           |                                               |
| -------------------------------- | --------------------------------------------- |
| `value`                          | the HTML; setting it does not fire `input`    |
| `options`                        | everything else the React component takes     |
| `editor`                         | the TipTap editor, once ready                 |
| `focus()`, `uploadPending()`     |                                               |
| `input`, `change`, `kolom-ready` | events; `change` fires when the field is left |
