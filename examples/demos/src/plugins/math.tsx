import { math } from '@lipikit/plugin-math';
import { LipikitEditor } from 'lipikit';

import 'katex/dist/katex.min.css';

const plugins = [math()];

export function MathEditor() {
  return (
    <LipikitEditor
      label="Lesson"
      plugins={plugins}
      toolbar="block | bold italic | math mathBlock"
      defaultValue='<p>Click <span data-type="inline-math" data-latex="E = mc^2"></span> to change it.</p>'
    />
  );
}
