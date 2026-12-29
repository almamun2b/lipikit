# @lipikit/core

The headless core of the [Lipikit](https://github.com/almamun2b/lipikit) editor: the kernel, the plugin,
tool and block API, presets, content rules, messages (`en`, `bn`) and the built-in editing
features. It has no UI and does not depend on React.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/lipikit/blob/main/FEATURES.md).

```ts
import { createKit, defineTool } from '@lipikit/core';
import { Editor } from '@tiptap/core';

const kit = createKit({ preset: 'blog', locale: 'bn' });
const editor = new Editor({ element, extensions: kit.extensions });
kit.toolState('bold', editor)?.run();
```

## License

MIT
