# @lipikit/plugin-ai

An AI writing assistant for the [Lipikit](https://github.com/almamun2b/lipikit) rich text editor.
It asks your model through your own server; no key is in the page.

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-ai
```

```tsx
import { ai } from '@lipikit/plugin-ai';
import { LipikitEditor } from '@lipikit/react';

const plugins = [
  ai({
    complete: async ({ instruction, text, signal }) => {
      const response = await fetch('/api/write', {
        method: 'POST',
        body: JSON.stringify({ instruction, text }),
        signal,
      });
      return response.text();
    },
  }),
];

<LipikitEditor plugins={plugins} />;
```

## License

MIT
