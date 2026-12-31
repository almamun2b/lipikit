---
title: React
description: 'Use the Lipikit rich text editor in React: controlled and uncontrolled text, forms, refs, hooks and your own layout.'
keywords: [React rich text editor, React WYSIWYG, Lipikit React]
---

## Who holds the text

```tsx
// The editor keeps it.
<LipikitEditor defaultValue="<p>Hello</p>" onChange={save} />;

// You keep it.
const [body, setBody] = useState('<p>Hello</p>');
<LipikitEditor value={body} onChange={setBody} />;
```

`value` and `defaultValue` take HTML or a JSON document. `onChangeJSON` gives the JSON.

## In a form

With a `name`, the HTML is sent with the form around the editor:

```tsx
<form action="/posts" method="post">
  <LipikitEditor name="body" label="Body" />
  <button>Publish</button>
</form>
```

## The handle

```tsx
import { useRef } from 'react';
import { LipikitEditor, type LipikitHandle } from 'lipikit';

const ref = useRef<LipikitHandle>(null);

<LipikitEditor ref={ref} />;
ref.current?.focus();
ref.current?.getHTML();
ref.current?.getJSON();
ref.current?.setContent('<p>New</p>'); // does not call onChange
ref.current?.editor; // the TipTap editor
```

## Props

| Prop                                                | What it does                                                     |
| --------------------------------------------------- | ---------------------------------------------------------------- |
| `preset`, `toolbar`, `moreMenu`                     | [what is shown](../customise/toolbar.md)                         |
| `plugins`, `exclude`, `extensions`                  | [what the editor can do](../customise/plugins.md)                |
| `content`                                           | [the rules of the document](../customise/content-rules.md)       |
| `adapters`                                          | [uploads, library, preview, mentions](../guides/media.md)        |
| `locale`, `messages`                                | [languages](../customise/languages.md)                           |
| `theme`, `classNames`, `unstyled`, `icons`          | [looks](../customise/theming.md)                                 |
| `components`                                        | your own `Button` and `Dialog`                                   |
| `value`, `defaultValue`, `onChange`, `onChangeJSON` | the text                                                         |
| `onReady`, `onFocus`, `onBlur`                      | events, each with the TipTap editor                              |
| `editable`, `autoFocus`, `placeholder`              | behaviour                                                        |
| `label`, `id`, `name`, `dir`, `lang`, `invalid`     | the text field                                                   |
| `bubbleMenus`, `dragHandle`                         | `false` hides them                                               |
| `statusBar`, `statusItems`                          | [the line under the text](../guides/writing-tools.md)            |
| `autosave`                                          | [drafts and saving](../guides/writing-tools.md#autosave)         |
| `panels`, `controls`, `dialogs`                     | [your own parts](../customise/plugins.md#a-button-with-a-window) |
| `fallback`                                          | shown while the editor is set up, and on the server              |

The full types are in the [API reference](/docs/api).

`preset`, `toolbar`, `statusBar`, `locale`, `content`, `shortcuts`, `messages`, `placeholder` and the names of
your plugins are compared by value: changing one builds a new editor that keeps the text. New
adapter functions on each render change nothing.

## Arrange the parts yourself

`LipikitEditor` is these parts put together. Use them to leave one out or add your own:

```tsx
import {
  LipikitBubbleMenus,
  LipikitContent,
  LipikitDialogs,
  LipikitFindPanel,
  LipikitRoot,
  LipikitStatusBar,
  LipikitToolbar,
  useLipikit,
} from 'lipikit';

function Clear() {
  const { editor } = useLipikit();
  return <button onClick={() => editor.commands.clearContent(true)}>Start again</button>;
}

<LipikitRoot preset="blog">
  <LipikitContent />
  <LipikitToolbar />
  <LipikitFindPanel />
  <LipikitBubbleMenus />
  <LipikitStatusBar />
  <LipikitDialogs />
  <Clear />
</LipikitRoot>;
```
