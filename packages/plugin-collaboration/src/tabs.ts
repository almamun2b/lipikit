import { applyAwarenessUpdate, Awareness, encodeAwarenessUpdate } from 'y-protocols/awareness';
import * as Y from 'yjs';

type Message =
  | { type: 'hello'; vector: Uint8Array }
  | { type: 'update'; update: Uint8Array }
  | { type: 'awareness'; update: Uint8Array };

/**
 * Shares a document between the tabs of one browser, with no server: for trying collaboration out.
 * For people on different computers use a provider such as y-websocket or Hocuspocus.
 */
export function tabsProvider(document: Y.Doc, room: string) {
  const channel = new BroadcastChannel(`lipikit:${room}`);
  const awareness = new Awareness(document);
  const send = (message: Message) => {
    channel.postMessage(message);
  };

  const onUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin !== channel) send({ type: 'update', update });
  };
  const onAwareness = (
    { added, updated, removed }: Record<'added' | 'updated' | 'removed', number[]>,
    origin: unknown,
  ) => {
    if (origin === channel) return;
    const changed = [...added, ...updated, ...removed];
    send({ type: 'awareness', update: encodeAwarenessUpdate(awareness, changed) });
  };
  const leave = () => {
    awareness.setLocalState(null);
  };

  channel.onmessage = ({ data }: MessageEvent<Message>) => {
    if (data.type === 'update') Y.applyUpdate(document, data.update, channel);
    else if (data.type === 'awareness') applyAwarenessUpdate(awareness, data.update, channel);
    else {
      send({ type: 'update', update: Y.encodeStateAsUpdate(document, data.vector) });
      const everyone = [...awareness.getStates().keys()];
      send({ type: 'awareness', update: encodeAwarenessUpdate(awareness, everyone) });
    }
  };
  document.on('update', onUpdate);
  awareness.on('update', onAwareness);
  addEventListener('pagehide', leave);
  send({ type: 'hello', vector: Y.encodeStateVector(document) });

  return {
    awareness,
    destroy: () => {
      leave();
      removeEventListener('pagehide', leave);
      document.off('update', onUpdate);
      awareness.destroy();
      channel.close();
    },
  };
}
