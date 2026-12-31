import { LipikitEditor } from 'lipikit';
import { useState } from 'react';

const CORNERS = ['none', 'sm', 'md', 'lg', '1.5rem'];

export function ShapeEditor() {
  const [radius, setRadius] = useState('1.5rem');
  return (
    <>
      <label>
        Corners{' '}
        <select value={radius} onChange={(event) => setRadius(event.target.value)}>
          {CORNERS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <LipikitEditor
        preset="basic"
        label="Body"
        theme={{ radius, tokens: { 'toolbar-padding': '0.75rem', 'content-padding': '2rem' } }}
        defaultValue="<p>Rounder corners, and more room in the toolbar and around the text.</p>"
      />
    </>
  );
}
