import { LipikitEditor } from 'lipikit';

import './bootstrap.css';

export function BootstrapEditor() {
  return (
    <div className="bootstrap-page">
      <LipikitEditor
        preset="basic"
        label="Body"
        theme={{ radius: '0.375rem' }}
        defaultValue="<p>The editor reads the variables of Bootstrap 5.</p>"
      />
    </div>
  );
}
