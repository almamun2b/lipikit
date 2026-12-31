import { LipikitEditor } from 'lipikit';

export function OwnColours() {
  return (
    <LipikitEditor
      preset="basic"
      label="Body"
      theme={{
        colors: {
          background: { light: '#fffdf7', dark: '#1c1917' },
          foreground: { light: '#1c1917', dark: '#f5f5f4' },
          primary: { light: '#0f766e', dark: '#5eead4' },
          border: { light: '#d6d3d1', dark: '#44403c' },
        },
      }}
      defaultValue="<p>Four colours; hover, icons, menus and windows are made to match.</p>"
    />
  );
}
