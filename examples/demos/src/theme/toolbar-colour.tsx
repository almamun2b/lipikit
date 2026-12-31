import { LipikitEditor } from 'lipikit';

export function ToolbarColour() {
  return (
    <LipikitEditor
      preset="basic"
      label="Body"
      theme={{
        colors: { toolbar: { light: '#1e3a8a', dark: '#172554' } },
        tokens: {
          'button-active-bg': '#facc15',
          'button-active-text': '#000000',
          'button-radius': '999px',
        },
      }}
      defaultValue="<p>The icons turn white by themselves. Press <strong>Bold</strong>.</p>"
    />
  );
}
