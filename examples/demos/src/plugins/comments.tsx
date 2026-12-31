import { comments, memoryCommentStore } from '@lipikit/plugin-comments';
import { LipikitEditor } from 'lipikit';

// Kept while the page is open. Yours sends the threads to your server.
const store = memoryCommentStore();
const plugins = [comments({ store, user: { name: 'Rahima' } })];

export function CommentsEditor() {
  return (
    <LipikitEditor
      label="Draft"
      plugins={plugins}
      toolbar="bold italic | comment comments"
      defaultValue="<p>Select a few words and press the comment button.</p>"
    />
  );
}
