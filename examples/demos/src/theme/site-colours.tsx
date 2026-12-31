import { LipikitEditor } from 'lipikit';

import './site-colours.css';

export function SiteColours() {
  return (
    <div className="my-site">
      <LipikitEditor
        preset="basic"
        label="Body"
        defaultValue="<p>Only CSS: every editor inside takes these colours.</p>"
      />
    </div>
  );
}
