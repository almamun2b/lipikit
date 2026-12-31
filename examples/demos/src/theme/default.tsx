import { LipikitEditor } from 'lipikit';

export function DefaultTheme() {
  return (
    <LipikitEditor
      preset="basic"
      label="Body"
      defaultValue="<p>Nothing is set here: this is the look you get, in light and in dark.</p>"
    />
  );
}
