import { LipikitEditor } from 'lipikit';

export function PartColours() {
  return (
    <LipikitEditor
      preset="document"
      label="Body"
      theme={{
        // Every part has its own tokens. What you leave out keeps its usual colour.
        tokens: {
          'menubar-bg': { light: '#ede9fe', dark: '#2e1065' },
          'toolbar-bg': { light: '#f5f3ff', dark: '#1e1b4b' },
          'toolbar-border': { light: '#c4b5fd', dark: '#4c1d95' },
          'content-bg': { light: '#ffffff', dark: '#0f0a1f' },
          'status-bg': { light: '#ede9fe', dark: '#2e1065' },
          'root-border': { light: '#a78bfa', dark: '#6d28d9' },
        },
      }}
      defaultValue="<p>Menubar, toolbar, text and status line, each with a colour of its own.</p>"
    />
  );
}
