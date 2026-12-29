# Kolom (কলম)

A fully customisable rich text editor for React and any website, built on
[TipTap](https://tiptap.dev).

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/kolom/blob/main/FEATURES.md).

```bash
npm install kolom
```

```tsx
import { KolomEditor } from 'kolom';
import 'kolom/styles.css';

<KolomEditor preset="blog" defaultValue="<p>Hello</p>" onChange={(html) => save(html)} />;
```

| Import              | What it is                                    |
| ------------------- | --------------------------------------------- |
| `kolom`             | the React editor                              |
| `kolom/element`     | registers `<kolom-editor>`                    |
| `kolom/server`      | the HTML sanitizer and published-page helpers |
| `kolom/core`        | the headless core                             |
| `kolom/styles.css`  | the editor's styles                           |
| `kolom/content.css` | the styles of published text                  |

## License

MIT
