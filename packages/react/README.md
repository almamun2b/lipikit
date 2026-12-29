# @lipikit/react

The React editor of [Lipikit](https://github.com/almamun2b/lipikit). React 18.3 or 19.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/lipikit/blob/main/FEATURES.md).

```bash
npm install @lipikit/react @lipikit/themes
```

```tsx
import { LipikitEditor } from '@lipikit/react';
import '@lipikit/themes/styles.css';

<LipikitEditor
  preset="blog"
  toolbar="undo redo | block | bold italic | link image"
  defaultValue="<p>Hello</p>"
  onChange={(html) => save(html)}
  theme={{ mode: 'auto' }}
  adapters={{ media: { upload: async (file) => ({ src: await store(file) }) } }}
/>;
```

Build your own layout from `LipikitRoot`, `LipikitToolbar`, `LipikitContent`, `LipikitFindPanel`,
`LipikitBubbleMenus`, `LipikitDialogs` and `LipikitStatusBar`.

## License

MIT
