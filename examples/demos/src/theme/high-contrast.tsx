import { LipikitEditor } from 'lipikit';

export function HighContrastEditor() {
  return (
    <LipikitEditor
      preset="basic"
      label="Body"
      // Left out, the system setting of the reader decides.
      theme={{ contrast: 'more' }}
      defaultValue='<p>Texts and borders reach 7:1, <a href="/about">links</a> too.</p>'
    />
  );
}
