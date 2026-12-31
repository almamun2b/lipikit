# @lipikit/core

The headless core of the [Lipikit](https://github.com/almamun2b/lipikit) editor: the kernel, the plugin,
tool and block API, presets, content rules, messages (`en`, `bn`) and the built-in editing
features. It has no UI and does not depend on React.

```ts
import { createKit, createLipikitEditor } from '@lipikit/core';

const kit = createKit({ preset: 'blog', locale: 'bn' });
const editor = createLipikitEditor({ kit, element, content: '<p>Hello</p>' });
kit.toolState('bold', editor)?.run();
```

## License

MIT
