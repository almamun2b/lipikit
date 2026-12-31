import {
  LipikitBubbleMenus,
  LipikitContent,
  LipikitDialogs,
  LipikitRoot,
  LipikitToolbar,
  useEditorVersion,
  useLipikit,
} from 'lipikit';

/** A part of your own: `useLipikit` gives the editor to everything inside the root. */
function Footer() {
  const { editor } = useLipikit();
  useEditorVersion(editor);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8 }}>
      <div style={{ flex: 1, minInlineSize: 0 }}>
        <LipikitToolbar />
      </div>
      <button type="button" disabled={editor.isEmpty}>
        Send
      </button>
    </div>
  );
}

export function ChatEditor() {
  return (
    <LipikitRoot
      label="Message"
      toolbar="bold italic | link emoji"
      placeholder="Write a message…"
      dragHandle={false}
    >
      <LipikitContent />
      <Footer />
      <LipikitBubbleMenus />
      <LipikitDialogs />
    </LipikitRoot>
  );
}
