import { LipikitEditor } from 'lipikit';
import { useState } from 'react';

const START = '<p>The text lives in your own state.</p>';

export function ControlledEditor() {
  const [body, setBody] = useState(START);
  return (
    <>
      <LipikitEditor preset="basic" label="Body" value={body} onChange={setBody} />
      <p>
        {body.length} letters of HTML{' '}
        <button type="button" onClick={() => setBody(START)}>
          Start again
        </button>
      </p>
    </>
  );
}
