import { LipikitEditor } from 'lipikit';

export function OwnToolbar() {
  return (
    <LipikitEditor
      label="Body"
      // Names of tools; `|` starts a new group.
      toolbar="undo redo | block | bold italic underline | color highlight | link image"
      moreMenu="table quote codeBlock emoji"
      statusBar="words"
      defaultValue="<p>Only the tools you name, in your order. Rare ones wait behind the plus.</p>"
    />
  );
}
