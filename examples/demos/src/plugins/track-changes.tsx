import { trackChanges } from '@lipikit/plugin-track-changes';
import { LipikitEditor } from 'lipikit';

const plugins = [trackChanges({ user: { name: 'Rahima' }, enabled: true })];

export function TrackChangesEditor() {
  return (
    <LipikitEditor
      label="Draft"
      plugins={plugins}
      toolbar="bold italic | suggesting | nextChange acceptChange rejectChange"
      moreMenu="acceptAllChanges rejectAllChanges"
      defaultValue="<p>Take a word out or add one: it waits until someone accepts it.</p>"
    />
  );
}
