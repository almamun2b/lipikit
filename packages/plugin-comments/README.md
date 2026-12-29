# @lipikit/plugin-comments

Comments and review threads for the [Lipikit](https://github.com/almamun2b/lipikit) rich text
editor. The threads are kept wherever you say.

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-comments
```

```tsx
import { comments } from '@lipikit/plugin-comments';
import { LipikitEditor } from '@lipikit/react';

const plugins = [comments({ store, user: { name: 'Ana' } })];

<LipikitEditor plugins={plugins} />;
```

## License

MIT
