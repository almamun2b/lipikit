---
title: React
---

## Who holds the text

```tsx
// The editor keeps it.
<KolomEditor defaultValue="<p>Hello</p>" onChange={save} />;

// You keep it.
const [body, setBody] = useState('<p>Hello</p>');
<KolomEditor value={body} onChange={setBody} />;
```

`value` and `defaultValue` take HTML or a JSON document. `onChangeJSON` gives the JSON.

## In a form

With a `name`, the HTML is sent with the form around the editor:

```tsx
<form action="/posts" method="post">
  <KolomEditor name="body" label="Body" />
  <button>Publish</button>
</form>
```

## The handle

```tsx
import { useRef } from 'react';
import { KolomEditor, type KolomHandle } from 'kolom';

const ref = useRef<KolomHandle>(null);

<KolomEditor ref={ref} />;
ref.current?.focus();
ref.current?.getHTML();
ref.current?.getJSON();
ref.current?.setContent('<p>New</p>'); // does not call onChange
ref.current?.editor; // the TipTap editor
```

## Props

| Prop                                                | What it does                                        |
| --------------------------------------------------- | --------------------------------------------------- |
| `preset`, `toolbar`, `moreMenu`                     | [what is shown](../toolbar.md)                      |
| `plugins`, `exclude`, `extensions`                  | [what the editor can do](../plugins.md)             |
| `content`                                           | [the rules of the document](../content-rules.md)    |
| `adapters`                                          | [uploads, library, preview, mentions](../media.md)  |
| `locale`, `messages`                                | [languages](../languages.md)                        |
| `theme`, `classNames`, `unstyled`, `icons`          | [looks](../theming.md)                              |
| `components`                                        | your own `Button` and `Dialog`                      |
| `value`, `defaultValue`, `onChange`, `onChangeJSON` | the text                                            |
| `onReady`, `onFocus`, `onBlur`                      | events, each with the TipTap editor                 |
| `editable`, `autoFocus`, `placeholder`              | behaviour                                           |
| `label`, `id`, `name`, `dir`, `lang`, `invalid`     | the text field                                      |
| `bubbleMenus`                                       | `false` hides them                                  |
| `statusBar`, `statusItems`                          | [the line under the text](../writing-tools.md)      |
| `autosave`                                          | [drafts and saving](../writing-tools.md#autosave)   |
| `panels`, `controls`, `dialogs`                     | [your own parts](../plugins.md#your-own-windows)    |
| `fallback`                                          | shown while the editor is set up, and on the server |

The full types are in the [API reference](/docs/api).

`preset`, `toolbar`, `statusBar`, `locale`, `content`, `shortcuts`, `messages`, `placeholder` and the names of
your plugins are compared by value: changing one builds a new editor that keeps the text. New
adapter functions on each render change nothing.

## Arrange the parts yourself

`KolomEditor` is these parts put together. Use them to leave one out or add your own:

```tsx
import {
  KolomBubbleMenus,
  KolomContent,
  KolomDialogs,
  KolomFindPanel,
  KolomRoot,
  KolomStatusBar,
  KolomToolbar,
  useKolom,
} from 'kolom';

function Clear() {
  const { editor } = useKolom();
  return <button onClick={() => editor.commands.clearContent(true)}>Start again</button>;
}

<KolomRoot preset="blog">
  <KolomContent />
  <KolomToolbar />
  <KolomFindPanel />
  <KolomBubbleMenus />
  <KolomStatusBar />
  <KolomDialogs />
  <Clear />
</KolomRoot>;
```
