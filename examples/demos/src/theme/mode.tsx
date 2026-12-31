import { LipikitEditor } from 'lipikit';
import { useState } from 'react';

const MODES = ['inherit', 'light', 'dark', 'auto'] as const;

export function ModeEditor() {
  const [mode, setMode] = useState<(typeof MODES)[number]>('dark');
  return (
    <>
      <label>
        Mode{' '}
        <select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}>
          {MODES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <LipikitEditor
        preset="basic"
        label="Body"
        theme={{ mode }}
        defaultValue="<p>Inherit follows your page, auto follows the system of the reader.</p>"
      />
    </>
  );
}
