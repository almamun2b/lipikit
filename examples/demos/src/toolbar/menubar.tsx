import { LipikitEditor } from 'lipikit';

export function OwnMenubar() {
  return (
    <LipikitEditor
      label="Body"
      menubar={[
        { id: 'write', label: 'Write', items: 'undo redo | find' },
        { id: 'style', label: 'Style', items: 'bold italic underline | clear' },
        { id: 'add', label: 'Add', items: 'link image table | divider' },
      ]}
      toolbar="bold italic | link"
      defaultValue="<p>Three menus with names of your own. The arrow keys walk them.</p>"
    />
  );
}
