---
slug: /math
title: Math formulas
description: 'Write LaTeX formulas in the Lipikit rich text editor with KaTeX, and show them on your published pages.'
keywords: [math editor, LaTeX editor, KaTeX rich text editor]
---

`@lipikit/plugin-math` adds formulas written in LaTeX and drawn by [KaTeX](https://katex.org),
within a line or on a line of their own.

Try it, and copy the code: [demo](/demos/plugins/math).

```bash
npm install @lipikit/plugin-math katex@^0.18.2
```

```tsx
import { math } from '@lipikit/plugin-math';
import { LipikitEditor } from '@lipikit/react';
import 'katex/dist/katex.min.css';

const plugins = [math()];

export const Write = () => <LipikitEditor plugins={plugins} />;
```

**Formula** and **Formula on its own line** are in the `+` menu, the `/` menu and the Insert menu.
Click a formula to change it. A formula KaTeX can't read is refused with the reason. Typing
`$$x^2$$` within a line makes a formula too.

To put the tools on your own toolbar, name them `math` and `mathBlock`. Your macros go to KaTeX:

```ts
math({ katex: { macros: { '\\R': '\\mathbb{R}' } } });
```

## On the published page

The HTML keeps the source of a formula, which the [sanitizer](../guides/saving-and-showing.md) lets
through:

```html
<span data-latex="E = mc^2" data-type="inline-math"></span>
```

Draw it on your server or in the browser, after sanitizing:

```ts
import { renderMath } from '@lipikit/plugin-math/render';
import { sanitize } from '@lipikit/server';

const html = renderMath(sanitize(stored));
```

The page needs `katex/dist/katex.min.css`.

The `<lipikit-editor>` script from the CDN does not include plugin packages: use them with a
bundler.
