import { LipikitEditor } from 'lipikit';
import { useState } from 'react';

const TOOLS = `undo redo block fontFamily fontSize bold italic underline strike code subscript
  superscript color highlight case clear painter align lineHeight outdent indent up down ltr rtl
  bulletList orderedList taskList quote codeBlock callout divider table link image video audio
  characters emoji date details toc footnote anchor find source check spellcheck invisible help
  fullscreen focus`.split(/\s+/);

export function SingleTool() {
  const [tool, setTool] = useState('color');
  return (
    <>
      <label>
        Tool{' '}
        <select value={tool} onChange={(event) => setTool(event.target.value)}>
          {TOOLS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>{' '}
      <code>{`toolbar="${tool}"`}</code>
      <LipikitEditor
        label="Body"
        toolbar={tool}
        moreMenu={false}
        statusBar={false}
        defaultValue="<p>Select a few words and try the tool.</p>"
      />
    </>
  );
}
