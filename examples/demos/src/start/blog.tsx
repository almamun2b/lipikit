import { LipikitEditor } from 'lipikit';

export function BlogEditor() {
  return (
    <LipikitEditor
      preset="blog"
      label="Post"
      placeholder="Tell your story…"
      defaultValue="<h2>A day in Sylhet</h2><p>We left before sunrise.</p>"
    />
  );
}
