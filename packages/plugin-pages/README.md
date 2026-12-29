# @lipikit/plugin-pages

Page breaks, a page view, printing and PDF for the
[Lipikit](https://github.com/almamun2b/lipikit) rich text editor.

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-pages
```

```tsx
import { pages } from '@lipikit/plugin-pages';
import { LipikitEditor } from '@lipikit/react';

const plugins = [pages({ size: 'A4', footer: '{page} / {pages}' })];

<LipikitEditor plugins={plugins} />;
```

## License

MIT
