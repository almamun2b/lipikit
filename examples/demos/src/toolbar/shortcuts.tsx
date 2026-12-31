import { LipikitEditor } from 'lipikit';

export function OwnShortcuts() {
  return (
    <LipikitEditor
      label="Body"
      toolbar="bold italic strike | link | help"
      // `Mod` is Ctrl, or ⌘ on a Mac. `false` takes the keys away.
      shortcuts={{ link: 'Mod+Shift+K', strike: false }}
      defaultValue="<p>Press the question mark for the list of all keys.</p>"
    />
  );
}
