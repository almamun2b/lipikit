import { markdown } from '@lipikit/plugin-markdown';
import { LipikitEditor } from 'lipikit';

const plugins = [markdown({ fileName: 'notes.md' })];

export function MarkdownEditor() {
  return (
    <LipikitEditor
      label="Notes"
      plugins={plugins}
      toolbar="block | bold italic | bulletList | markdown"
      defaultValue="<h2>Notes</h2><ul><li><p>Paste Markdown, or download it</p></li></ul>"
    />
  );
}
