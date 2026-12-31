import { LipikitEditor } from 'lipikit';

export function InlineEditor() {
  return (
    // The toolbar floats over the text, so leave some room above it.
    <div style={{ paddingBlockStart: 64 }}>
      <LipikitEditor
        inline
        label="Page text"
        toolbar="block | bold italic | link"
        defaultValue="<h2>Edit me in place</h2><p>Click here: the toolbar appears.</p>"
      />
    </div>
  );
}
