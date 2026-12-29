---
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

## Your own windows

`ui.openDialog(name, data)` opens a window you give in `dialogs`:

```tsx
import { Button, Dialog, LipikitEditor, useLipikit } from 'lipikit';

function Greeting({ onClose }: { onClose: () => void }) {
  const { editor } = useLipikit();
  return (
    <Dialog title="Greeting" onClose={onClose}>
      <Button
        variant="primary"
        onClick={() => {
          editor.commands.insertContent('Hello!');
          onClose();
        }}
      >
        Insert
      </Button>
    </Dialog>
  );
}

// In a tool: run: ({ ui }) => ui.openDialog('greeting')
<LipikitEditor dialogs={{ greeting: ({ onClose }) => <Greeting onClose={onClose} /> }} />;
```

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

The names are `base`, `text`, `blocks`, `lists`, `table`, `link`, `media`, `document`,
`behaviour` and `slash`. What an excluded plugin writes is not kept when such a document is
opened, so exclude only what your documents never had.
