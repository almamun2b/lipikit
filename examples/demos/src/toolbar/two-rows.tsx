import { LipikitEditor } from 'lipikit';

export function TwoRows() {
  return (
    <LipikitEditor
      label="Body"
      toolbar={['undo redo | block fontFamily fontSize', 'bold italic | align | bulletList table']}
      moreMenu={false}
      defaultValue="<p>Two rows, and no plus menu.</p>"
    />
  );
}
