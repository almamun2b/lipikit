---
slug: /plugins
title: Plugins and your own tools
description: 'Write your own tools, buttons, windows and TipTap extensions for the Lipikit editor with its plugin API.'
keywords: [editor plugins, custom toolbar button, TipTap extension]
---

Every built-in feature is a plugin, written with the same API as yours.

## A tool

```tsx
import { definePlugin, defineTool, LipikitEditor } from 'lipikit';

const stamp = definePlugin({
  name: 'stamp',
  tools: [
    defineTool({
      id: 'stamp',
      label: 'Insert the date',
      icon: 'stamp',
      section: 'insert',
      shortcut: 'Mod+Shift+D',
      run: ({ editor }) => {
        editor.chain().focus().insertContent(new Date().toLocaleDateString()).run();
      },
    }),
  ],
});

<LipikitEditor
  plugins={[stamp]}
  toolbar="bold italic | stamp"
  icons={{ stamp: <span aria-hidden="true">📅</span> }}
/>;
```

A tool can also have `isActive`, `isDisabled` with a `disabledReason`, `isAvailable`, and a list
of `options` behind a ▾ — see [`Tool`](/docs/api) in the API reference. A tool with the id of a
built-in one replaces it.

## A plugin

A plugin can bring TipTap extensions, tools, blocks for the `/` menu and messages:

```ts
import { Node } from '@tiptap/core';
import { definePlugin } from 'lipikit';

export const signature = definePlugin({
  name: 'signature',
  extensions: () => [MySignatureNode],
  messages: { en: { 'block.signature': 'Signature' }, bn: { 'block.signature': 'স্বাক্ষর' } },
  blocks: [
    {
      id: 'signature',
      label: 'block.signature',
      keywords: 'sign name',
      icon: 'link',
      run: ({ editor }) => editor.commands.insertContent('<p>— </p>'),
    },
  ],
});
```

If your extension writes its own tags or attributes, also allow them on the server with the
sanitizer's `extend` option, or they are removed when you clean the HTML.

## A button with a window

A button of your own, like the link button: a tool for the bar, and a window you give in `dialogs`.
`ui.openDialog(name, data)` opens it.

```tsx
import {
  Button,
  definePlugin,
  defineTool,
  Dialog,
  Field,
  LipikitEditor,
  useLipikit,
} from 'lipikit';
import { useState } from 'react';

const product = definePlugin({
  name: 'product',
  tools: [
    defineTool({
      id: 'product',
      label: 'Product',
      icon: 'product',
      section: 'insert',
      run: ({ ui }) => ui.openDialog('product'),
    }),
  ],
});

function ProductWindow({ onClose }: { onClose: () => void }) {
  const { editor } = useLipikit();
  const [name, setName] = useState('');
  return (
    <Dialog title="Product" onClose={onClose}>
      <Field
        label="Name"
        data-autofocus=""
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        variant="primary"
        disabled={!name}
        onClick={() => {
          onClose();
          editor.commands.insertContent({ type: 'text', text: name });
        }}
      >
        Insert
      </Button>
    </Dialog>
  );
}

<LipikitEditor
  plugins={[product]}
  toolbar="bold italic | link product"
  icons={{ product: <ShoppingBag /> }}
  dialogs={{ product: ({ onClose }) => <ProductWindow onClose={onClose} /> }}
/>;
```

`Dialog`, `Field` and `Button` look like the rest of the editor; use your own components for a
design of your own. What a user typed is text, so insert it as a text node like above, not as HTML.

To add an option to a button that exists already, use
[`toolOptions`](./toolbar.md#options-of-your-own). For pictures, see
[Your media library](../guides/media.md#your-media-library).

## Something in the line under the text

A plugin can keep an item there. It draws plain DOM, so it works in every framework:

```ts
definePlugin({
  name: 'clock',
  status: [
    {
      name: 'clock',
      mount: (element) => {
        const draw = () => (element.textContent = new Date().toLocaleTimeString());
        draw();
        const timer = setInterval(draw, 1000);
        return () => clearInterval(timer);
      },
    },
  ],
});
```

It stands at the end unless `statusBar` names it.

## Panels and controls

A tool with `panel: 'name'` opens `panels.name` behind its ▾; a tool with `control: 'name'` is
drawn by `controls.name` instead of a button.

```tsx
<LipikitEditor panels={{ swatches: (close) => <Swatches onPick={close} /> }} />
```

## Leave something out

```tsx
<LipikitEditor exclude={['media', 'table']} />
```

The names are `base`, `text`, `blocks`, `lists`, `table`, `details`, `outline`, `link`, `media`,
`document`, `dateTime`, `invisible`, `help`, `behaviour`, `slash`, `emojiSuggest` and `mention`. What an excluded plugin writes is not kept when such a document is
opened, so exclude only what your documents never had.
