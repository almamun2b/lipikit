import { ai, type AiRequest } from '@lipikit/plugin-ai';
import { LipikitEditor } from 'lipikit';

/** Stands in for your model. Yours calls your own server, which holds the key. */
async function* complete({ text, signal }: AiRequest) {
  for (const word of `This is where the answer of your model goes. You sent: ${text}`.split(' ')) {
    if (signal.aborted) return;
    await new Promise((done) => setTimeout(done, 60));
    yield `${word} `;
  }
}

const plugins = [ai({ complete })];

export function AiEditor() {
  return (
    <LipikitEditor
      label="Draft"
      plugins={plugins}
      toolbar="bold italic | ai"
      defaultValue="<p>Select some words and ask the assistant.</p>"
    />
  );
}
