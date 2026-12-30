# @lipikit/plugin-collaboration

Real-time collaboration for the [Lipikit](https://github.com/almamun2b/lipikit) rich text editor,
with [Yjs](https://yjs.dev). You choose the server: y-websocket, Hocuspocus, y-webrtc or your own.

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-collaboration yjs y-protocols
```

```tsx
import { collaboration } from '@lipikit/plugin-collaboration';
import { LipikitEditor } from '@lipikit/react';
import { WebsocketProvider } from 'y-websocket';
import * as Y from 'yjs';

const shared = new Y.Doc();
const provider = new WebsocketProvider('wss://your.server', 'room', shared);
const plugins = [collaboration({ document: shared, provider, user: { name: 'Ana' } })];

<LipikitEditor plugins={plugins} />;
```

## License

MIT
