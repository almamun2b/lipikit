import { LipikitEditor } from 'lipikit';

export function BengaliEditor() {
  return (
    <LipikitEditor
      locale="bn"
      lang="bn"
      preset="blog"
      label="লেখা"
      defaultValue="<h2>শুভ সকাল</h2><p>বোতাম, মেনু, জানালা সব বাংলায়।</p>"
    />
  );
}
