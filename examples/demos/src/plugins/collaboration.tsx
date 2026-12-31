import { collaboration } from '@lipikit/plugin-collaboration';
import { LipikitEditor } from 'lipikit';
import { useEffect, useState } from 'react';
import * as Y from 'yjs';

/** Two people on one page. In your app each has a browser, and a Yjs provider between them. */
function connect() {
  const rahima = new Y.Doc();
  const kamal = new Y.Doc();
  const link = () => {
    const toKamal = (update: Uint8Array) => Y.applyUpdate(kamal, update);
    const toRahima = (update: Uint8Array) => Y.applyUpdate(rahima, update);
    Y.applyUpdate(kamal, Y.encodeStateAsUpdate(rahima));
    Y.applyUpdate(rahima, Y.encodeStateAsUpdate(kamal));
    rahima.on('update', toKamal);
    kamal.on('update', toRahima);
    return () => {
      rahima.off('update', toKamal);
      kamal.off('update', toRahima);
    };
  };
  return {
    link,
    rahima: [collaboration({ document: rahima, initialContent: '<p>Write in either one.</p>' })],
    kamal: [collaboration({ document: kamal })],
  };
}

export function CollaborationEditor() {
  const [{ link, rahima, kamal }] = useState(connect);
  useEffect(link, [link]);
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <LipikitEditor preset="minimal" label="Rahima" plugins={rahima} />
      <LipikitEditor preset="minimal" label="Kamal" plugins={kamal} />
    </div>
  );
}
