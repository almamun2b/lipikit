import type { Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';

import { byBlock } from './by-block';

const counters = new WeakMap<Editor, (block: Node) => { words: number; characters: number }>();

/** The words and characters of the text, as the character count extension counts them. */
export function textCounts(editor: Editor) {
  const storage = editor.storage.characterCount;
  let count = counters.get(editor);
  if (!count) {
    count = byBlock((block) => ({
      words: storage.words({ node: block }),
      // A block with nothing inside, such as a picture, counts as one in the whole text.
      characters: storage.characters({ node: block }) + (block.isLeaf ? 1 : 0),
    }));
    counters.set(editor, count);
  }
  let words = 0;
  let characters = 0;
  editor.state.doc.forEach((block) => {
    const found = count(block);
    words += found.words;
    characters += found.characters;
  });
  return { words, characters };
}
