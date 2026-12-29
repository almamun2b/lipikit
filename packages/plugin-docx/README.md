# @lipikit/plugin-docx

Word files in and out of the [Lipikit](https://github.com/almamun2b/lipikit) rich text editor.

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-docx
```

```tsx
import { word } from '@lipikit/plugin-docx';
import { LipikitEditor } from '@lipikit/react';

const plugins = [word()];

<LipikitEditor plugins={plugins} />;
```

On a server:

```ts
import { toDocx } from '@lipikit/plugin-docx/export';

const file = await toDocx(editorJson);
```

## License

MIT
