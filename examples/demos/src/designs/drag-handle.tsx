import { LipikitEditor } from 'lipikit';
import { useState } from 'react';

const TEXT = `<h2>Packing list</h2><p>Passport and tickets</p><p>Charger</p><p>A good book</p>`;

export function DragHandle() {
  const [on, setOn] = useState(true);
  const [text, setText] = useState(TEXT);
  return (
    <>
      <label>
        <input type="checkbox" checked={on} onChange={() => setOn(!on)} /> Drag handle
      </label>
      <LipikitEditor preset="basic" label="Body" dragHandle={on} value={text} onChange={setText} />
    </>
  );
}
