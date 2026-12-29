---
title: Vue, Angular, Svelte and server apps
---

Install the element and import it once:

```bash
npm install @kolom-editor/element @kolom-editor/themes
```

```ts
import '@kolom-editor/element/auto';
import '@kolom-editor/themes/styles.css';
```

## Vue

Tell the compiler the tag is a custom element:

```ts title="vite.config.ts"
vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'kolom-editor' } } });
```

```html
<kolom-editor :value.prop="body" @input="body = $event.target.value"></kolom-editor>
```

## Angular

Add `CUSTOM_ELEMENTS_SCHEMA` to the component, then:

```html
<kolom-editor [value]="body" (input)="body = $any($event.target).value"></kolom-editor>
```

## Svelte

```html
<kolom-editor value="{body}" oninput="{(event)" ="">
  (body = event.currentTarget.value)}></kolom-editor
>
```

## PHP, Django, Rails and other server apps

Print the stored HTML inside a `<template>` and let the form send it back:

```php
<form method="post">
  <kolom-editor name="body"><template><?= $cleanHtml ?></template></kolom-editor>
  <button>Save</button>
</form>
```

The HTML put there must already be clean, and what comes back must be cleaned again with your
language's HTML sanitizer before it is stored or shown. `@kolom-editor/server` does that for
Node; see [Saving and showing](../saving-and-showing.md) for the markup an allow-list needs.

:::note
The Vue binding is covered by a browser test of
[`examples/vue`](https://github.com/almamun2b/kolom/tree/main/examples/vue). The Angular and
Svelte snippets use the same `value` property and `input` event, but no example app tests them
yet.
:::
