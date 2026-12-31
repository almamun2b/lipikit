import { LipikitEditor } from 'lipikit';
import { useState } from 'react';

export function FormEditor() {
  const [sent, setSent] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const body = new FormData(event.currentTarget).get('body');
        setSent(typeof body === 'string' ? body : '');
      }}
    >
      {/* With a name, the HTML goes with the form, like a <textarea>. */}
      <LipikitEditor preset="basic" name="body" label="Body" defaultValue="<p>Hello</p>" />
      <button type="submit">Publish</button>
      {sent ? <output>Sent: {sent}</output> : null}
    </form>
  );
}
