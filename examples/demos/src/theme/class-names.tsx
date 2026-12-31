import { LipikitEditor } from 'lipikit';

import './class-names.css';

export function ClassNamesEditor() {
  return (
    <LipikitEditor
      preset="basic"
      label="Body"
      // With Tailwind CSS these would be its classes, such as `toolbar: 'bg-slate-100 px-4'`.
      classNames={{ toolbar: 'my-toolbar', button: 'my-button', content: 'my-text' }}
      defaultValue="<p>Your classes are added to the parts you name.</p>"
    />
  );
}
