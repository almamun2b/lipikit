import { pages } from '@lipikit/plugin-pages';
import { LipikitEditor } from 'lipikit';

const plugins = [
  pages({ size: 'A5', margin: 15, header: 'Letter', footer: '{page} / {pages}', view: true }),
];

export function PagesEditor() {
  return (
    <LipikitEditor
      label="Letter"
      plugins={plugins}
      toolbar="block | bold italic align | pageView pageBreak print"
      defaultValue="<h2>Dear reader</h2><p>This is as wide as the paper it is printed on.</p>"
    />
  );
}
