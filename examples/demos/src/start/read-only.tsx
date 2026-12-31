import { LipikitEditor } from 'lipikit';
import { useState } from 'react';

export function ReadOnlyEditor() {
  const [editable, setEditable] = useState(false);
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={editable}
          onChange={(event) => setEditable(event.target.checked)}
        />{' '}
        Let me write
      </label>
      <LipikitEditor
        preset="basic"
        label="Terms"
        editable={editable}
        defaultValue="<h2>Terms</h2><p>This text can be read and copied, not changed.</p>"
      />
    </>
  );
}
