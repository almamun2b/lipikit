import { LipikitEditor } from 'lipikit';

/** Stands in for a request to your server. */
const save = async (html: string) => {
  await new Promise((done) => setTimeout(done, 600));
  console.info('Saved', html);
};

export function AutosaveEditor() {
  return (
    <LipikitEditor
      preset="basic"
      label="Post"
      // One key for each document. The draft is also kept in the browser until it is saved.
      autosave={{ key: 'post-42', save }}
      defaultValue="<p>Write a word, wait a second, and look at the line below.</p>"
    />
  );
}
