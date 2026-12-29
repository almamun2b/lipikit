# @kolom-editor/core

The headless core of the [Kolom](https://github.com/almamun2b/kolom) editor: the kernel, the plugin,
tool and block API, presets, content rules, messages (`en`, `bn`) and the built-in editing
features. It has no UI and does not depend on React.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/kolom/blob/main/FEATURES.md).

```ts
import { createKit, defineTool } from '@kolom-editor/core';
import { Editor } from '@tiptap/core';

const kit = createKit({ preset: 'blog', locale: 'bn' });
const editor = new Editor({ element, extensions: kit.extensions });
kit.toolState('bold', editor)?.run();
```

## License

MIT
