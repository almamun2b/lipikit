import { LipikitEditor } from 'lipikit';

export function RightClickMenu() {
  return (
    <LipikitEditor
      label="Body"
      preset="basic"
      contextMenu={[
        { in: 'selection', items: 'bold italic | link' },
        { in: 'table', items: 'tableRowAfter tableColumnAfter | tableDelete' },
      ]}
      defaultValue="<p>Select a word and right-click it.</p><table><tbody><tr><th><p>Or</p></th><th><p>here</p></th></tr></tbody></table>"
    />
  );
}
