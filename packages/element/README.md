# @kolom-editor/element

The [Kolom](https://github.com/almamun2b/kolom) editor as `<kolom-editor>`, for plain HTML and
any framework.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/kolom/blob/main/FEATURES.md).

## Plain HTML

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@kolom-editor/element/dist/cdn/kolom-editor.css"
/>
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/@kolom-editor/element/dist/cdn/kolom-editor.js"
></script>

<form>
  <kolom-editor name="body" preset="blog" label="Body" required>
    <p>Hello</p>
  </kolom-editor>
  <button>Save</button>
</form>
```

## With a bundler

```ts
import '@kolom-editor/element/auto';
import '@kolom-editor/themes/styles.css';

const editor = document.querySelector('kolom-editor')!;
editor.options = { adapters: { media: { upload: async (file) => ({ src: await store(file) }) } } };
editor.addEventListener('input', () => console.log(editor.value));
```

## API

| Attribute                               |                                                    |
| --------------------------------------- | -------------------------------------------------- |
| `preset`, `toolbar`, `locale`           | what the editor offers; `toolbar="false"` hides it |
| `theme`                                 | `light`, `dark` or `auto`                          |
| `label`, `placeholder`, `dir`, `lang`   | the text field                                     |
| `name`, `value`, `required`, `readonly` | as on a `<textarea>`                               |
| `statusbar`, `bubble-menus`             | `"false"` hides them                               |
| `unstyled`                              | no Kolom classes                                   |

Properties: `value`, `options` (everything `<KolomEditor>` takes), `editor`. Methods: `focus()`,
`uploadPending()`. Events: `input`, `change`, `kolom-ready`.

## License

MIT
