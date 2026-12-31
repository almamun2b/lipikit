import { LipikitEditor } from 'lipikit';

export function DocumentEditor() {
  return (
    <LipikitEditor
      preset="document"
      label="Report"
      defaultValue="<h1>Annual report</h1><p>Named menus above, as in a word processor.</p>"
    />
  );
}
