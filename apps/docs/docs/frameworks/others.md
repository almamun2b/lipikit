---
title: Vue, Angular, Svelte and server apps
description: 'Use the Lipikit web component as a rich text editor in Vue, Angular, Svelte and server-rendered apps such as PHP.'
keywords: [Vue rich text editor, Angular rich text editor, Svelte editor]
---

Install the element and import it once:

```bash
npm install @lipikit/element @lipikit/themes
```

```ts
import '@lipikit/element/auto';
import '@lipikit/themes/styles.css';
```

## Vue

Tell the compiler the tag is a custom element:

```ts title="vite.config.ts"
vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'lipikit-editor' } } });
```

```html
<lipikit-editor :value.prop="body" @input="body = $event.target.value"></lipikit-editor>
```

## Angular

Add `CUSTOM_ELEMENTS_SCHEMA` to the component, then:

```html
<lipikit-editor [value]="body" (input)="body = $any($event.target).value"></lipikit-editor>
```

## Svelte

```svelte
<script>
  let body = $state('<p>Hello</p>');
</script>

<lipikit-editor value={body} oninput={(event) => (body = event.currentTarget.value)}></lipikit-editor>
```

## PHP, Django, Rails and other server apps

Print the stored HTML inside a `<template>` and let the form send it back:

```php
<form method="post">
  <lipikit-editor name="body"><template><?= $cleanHtml ?></template></lipikit-editor>
  <button>Save</button>
</form>
```

The HTML put there must already be clean, and what comes back must be cleaned again with your
language's HTML sanitizer before it is stored or shown. `@lipikit/server` does that for
Node; see [Saving and showing](../guides/saving-and-showing.md) for the markup an allow-list needs.

:::note
The Vue binding is covered by a browser test of
[`examples/vue`](https://github.com/almamun2b/lipikit/tree/main/examples/vue). The Angular and
Svelte snippets use the same `value` property and `input` event, but no example app tests them
yet.
:::
