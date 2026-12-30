---
slug: /build-a-feature
title: Build your own feature
description: 'Step by step: add a new block to the Lipikit rich text editor with its own button, slash menu entry, two languages, server rule and test.'
keywords: [custom editor block, TipTap node, extend rich text editor]
---

This page builds a **product card**: a block with a name, a price and a link. It gets a button, an entry in
the `/` menu, words in two languages, a rule on the server and a test. The code comes straight from
[`examples/custom-tools`](https://github.com/almamun2b/lipikit/tree/main/examples/custom-tools), which you can
run and copy.

For something smaller, such as one button, start with the [recipes](./recipes.md).

## 1. What is stored

Decide this first, because old texts keep it for years. Write HTML that a page can show without a script:

```html
<div class="product-card">
  <a href="/shop/cup">Cup</a>
  <span class="product-card-price">৳ 350</span>
</div>
```

## 2. The block

A TipTap node says how that HTML is read and written. `Node` comes from `lipikit/core`, so you need no
TipTap of your own, and there are never two versions of it on the page.

```ts title="node.ts" file=custom-tools/src/recipes/06-product-card/node.ts

```

`parseHTML` also runs on what is pasted. That is why the address is checked there, with the same rules as every
link of the editor. `rendered: false` keeps the values out of the attributes, as the content shows them
already.

## 3. The words

Every text has a key, and each language has a list. `node.<name>` is what the status line calls the block.

```ts title="messages.ts" file=custom-tools/src/recipes/06-product-card/messages.ts

```

## 4. The button and the `/` menu

`ui.openDialog('form', …)` opens a small window with fields that the editor draws itself. The same function
makes a new card and changes the selected one.

```ts title="plugin.ts" file=custom-tools/src/recipes/06-product-card/plugin.ts

```

:::tip
A block's `run` gets a `range` when it is chosen in the `/` menu: the characters that were typed to find it.
Delete it, or `/product` stays in the text.
:::

## 5. The server

The sanitizer removes everything it doesn't know, so your new markup must be allowed there. This is the step
that is most often forgotten: the block works in the editor and is gone after saving.

```ts title="server.ts" file=custom-tools/src/recipes/06-product-card/server.ts

```

```ts
import { createSanitizer } from 'lipikit/server';

import { allowProductCard } from './server';

const clean = createSanitizer({ extend: allowProductCard });
```

## 6. How it looks

One stylesheet, used by the editor and by the published page:

```css title="product-card.css" file=custom-tools/src/recipes/06-product-card/product-card.css

```

## 7. In the editor

```tsx title="index.tsx" file=custom-tools/src/recipes/06-product-card/index.tsx

```

## 8. The test

`createLipikitEditor` needs no screen, so the whole way can be tested quickly: open, save, clean, open again.

```ts title="product-card.test.ts" file=custom-tools/src/recipes/06-product-card/product-card.test.ts

```

## Before you ship it

- The button works with the keyboard and has a name. A tool made with `defineTool` does.
- The HTML comes back from the server the same, and a harmful value does not.
- Each text is in every language you offer.
- The block can be read without your script and your CSS.
