# @lipikit/plugin-markdown

Markdown in and out of the [Lipikit](https://github.com/almamun2b/lipikit) rich text editor:
paste Markdown, open a `.md` file, copy or download the text as Markdown.

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-markdown
```

```tsx
import { markdown } from '@lipikit/plugin-markdown';
import { LipikitEditor } from '@lipikit/react';

const plugins = [markdown()];

<LipikitEditor plugins={plugins} />;
```

The converters work on their own too:

```ts
import { htmlToMarkdown, markdownToHtml } from '@lipikit/plugin-markdown';
```

`markdownToHtml` keeps HTML written inside the Markdown. Sanitize it with `@lipikit/server` before
you show it.

## License

MIT
