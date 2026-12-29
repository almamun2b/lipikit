# @kolom-editor/react

The React editor of [Kolom](https://github.com/almamun2b/kolom). React 18.3 or 19.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/kolom/blob/main/FEATURES.md).

```bash
npm install @kolom-editor/react @kolom-editor/themes
```

```tsx
import { KolomEditor } from '@kolom-editor/react';
import '@kolom-editor/themes/styles.css';

<KolomEditor
  preset="blog"
  toolbar="undo redo | block | bold italic | link image"
  defaultValue="<p>Hello</p>"
  onChange={(html) => save(html)}
  theme={{ mode: 'auto' }}
  adapters={{ media: { upload: async (file) => ({ src: await store(file) }) } }}
/>;
```

Build your own layout from `KolomRoot`, `KolomToolbar`, `KolomContent`, `KolomFindPanel`,
`KolomBubbleMenus`, `KolomDialogs` and `KolomStatusBar`.

## License

MIT
