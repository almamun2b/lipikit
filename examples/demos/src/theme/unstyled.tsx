import { LipikitEditor } from 'lipikit';

import './unstyled.css';

export function UnstyledEditor() {
  return (
    <LipikitEditor
      unstyled
      className="plain-editor"
      preset="minimal"
      label="Comment"
      defaultValue="<p>No styles of ours, only yours.</p>"
    />
  );
}
