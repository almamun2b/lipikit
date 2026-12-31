import { LipikitEditor } from 'lipikit';
import { Bold, Italic, Link2 } from 'lucide-react';

export function OwnIcons() {
  return (
    <LipikitEditor
      label="Body"
      toolbar="bold italic underline | link"
      // Any React node: an icon of your set, an <svg>, or a letter.
      icons={{
        bold: <Bold strokeWidth={3} />,
        italic: <Italic strokeWidth={3} />,
        underline: <u aria-hidden="true">U</u>,
        link: <Link2 strokeWidth={3} />,
      }}
      defaultValue="<p>Four icons of your own.</p>"
    />
  );
}
