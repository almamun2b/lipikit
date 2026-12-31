import { LipikitEditor } from 'lipikit';

import './shadcn.css';

export function ShadcnEditor() {
  return (
    <div className="shadcn-page">
      <LipikitEditor
        preset="basic"
        label="Body"
        className="shadow-sm"
        defaultValue="<p>The editor reads the variables of your shadcn/ui theme.</p>"
      />
    </div>
  );
}
