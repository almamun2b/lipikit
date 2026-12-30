# @lipikit/plugin-track-changes

Track changes for the [Lipikit](https://github.com/almamun2b/lipikit) rich text editor: suggest,
then accept or reject.

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-track-changes
```

```tsx
import { trackChanges } from '@lipikit/plugin-track-changes';
import { LipikitEditor } from '@lipikit/react';

const plugins = [trackChanges({ user: { name: 'Ana' } })];

<LipikitEditor plugins={plugins} />;
```

## License

MIT
