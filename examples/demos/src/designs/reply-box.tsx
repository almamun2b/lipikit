import {
  LipikitBubbleMenus,
  LipikitContent,
  LipikitDialogs,
  LipikitRoot,
  LipikitToolbar,
  useEditorVersion,
  useLipikit,
} from 'lipikit';
import { useState } from 'react';

import './reply-box.css';

function Buttons({ onReply }: { onReply: (html: string) => void }) {
  const { editor } = useLipikit();
  // Draws this again when the text changes, so the buttons know whether there is any.
  useEditorVersion(editor);
  const clear = () => editor.commands.clearContent(true);
  return (
    <div className="reply-foot">
      <LipikitToolbar />
      <button type="button" disabled={editor.isEmpty} onClick={clear}>
        Cancel
      </button>
      <button
        type="button"
        className="reply-send"
        disabled={editor.isEmpty}
        onClick={() => {
          onReply(editor.getHTML());
          clear();
        }}
      >
        Reply
      </button>
    </div>
  );
}

export function ReplyBox() {
  const [replies, setReplies] = useState([
    '<p>The new pictures look <strong>great</strong>. Can we use them on the home page?</p>',
  ]);
  return (
    <div className="replies">
      {replies.map((html, i) => (
        <article key={i} className="reply">
          <LipikitRoot editable={false} label={`Reply ${i + 1}`} defaultValue={html}>
            <LipikitContent />
          </LipikitRoot>
        </article>
      ))}
      <LipikitRoot
        label="Your reply"
        placeholder="Write a reply…"
        toolbar="bold italic code | bulletList | link emoji"
        dragHandle={false}
      >
        <LipikitContent />
        <Buttons onReply={(html) => setReplies([...replies, html])} />
        <LipikitBubbleMenus />
        <LipikitDialogs />
      </LipikitRoot>
    </div>
  );
}
