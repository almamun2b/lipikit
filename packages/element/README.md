# @lipikit/element

The [Lipikit](https://github.com/almamun2b/lipikit) editor as `<lipikit-editor>`, for plain HTML and
any framework.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/lipikit/blob/main/FEATURES.md).

## Plain HTML

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@lipikit/element/dist/cdn/lipikit-editor.css"
/>
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@lipikit/element/dist/cdn/lipikit-editor.js"
></script>

<form>
  <lipikit-editor name="body" preset="blog" label="Body" required>
    <p>Hello</p>
  </lipikit-editor>
  <button>Save</button>
</form>
```

## With a bundler

```ts
import '@lipikit/element/auto';
import '@lipikit/themes/styles.css';

const editor = document.querySelector('lipikit-editor')!;
editor.options = { adapters: { media: { upload: async (file) => ({ src: await store(file) }) } } };
editor.addEventListener('input', () => console.log(editor.value));
```

## API

| Attribute                                  |                                                    |
| ------------------------------------------ | -------------------------------------------------- |
| `preset`, `toolbar`, `locale`              | what the editor offers; `toolbar="false"` hides it |
| `theme`                                    | `light`, `dark` or `auto`                          |
| `label`, `placeholder`, `dir`, `lang`      | the text field                                     |
| `name`, `value`, `required`, `readonly`    | as on a `<textarea>`                               |
| `statusbar`, `bubble-menus`, `drag-handle` | `"false"` hides them                               |
| `inline`, `warn-on-leave`                  | edits in place; asks before leaving unsaved text   |
| `unstyled`                                 | no Lipikit classes                                 |

Properties: `value`, `options` (everything `<LipikitEditor>` takes), `editor`. Methods: `focus()`,
`uploadPending()`, `markSaved()`. Events: `input`, `change`, `lipikit-ready`.

## License

MIT
