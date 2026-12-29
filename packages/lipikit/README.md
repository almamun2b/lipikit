# Lipikit (লিপিকিট)

A fully customisable rich text editor for React and any website, built on
[TipTap](https://tiptap.dev).

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/lipikit/blob/main/FEATURES.md).

```bash
npm install lipikit
```

```tsx
import { LipikitEditor } from 'lipikit';
import 'lipikit/styles.css';

<LipikitEditor preset="blog" defaultValue="<p>Hello</p>" onChange={(html) => save(html)} />;
```

| Import                | What it is                                    |
| --------------------- | --------------------------------------------- |
| `lipikit`             | the React editor                              |
| `lipikit/element`     | registers `<lipikit-editor>`                  |
| `lipikit/server`      | the HTML sanitizer and published-page helpers |
| `lipikit/core`        | the headless core                             |
| `lipikit/styles.css`  | the editor's styles                           |
| `lipikit/content.css` | the styles of published text                  |

## License

MIT
