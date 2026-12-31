import { LipikitEditor } from 'lipikit';

export function NoToolbar() {
  return (
    <LipikitEditor
      label="Notes"
      toolbar={false}
      statusBar={false}
      defaultValue="<p>Select a word for the menu over it, or type / on a new line.</p>"
    />
  );
}
