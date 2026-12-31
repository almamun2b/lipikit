import type { Editor } from '@tiptap/core';
import type { Transaction } from '@tiptap/pm/state';

/**
 * Places in the text that stay right while a window is open and the text changes, by the reader
 * or by someone else who writes in it. `follow` starts, and gives what stops it.
 */
export function placesIn(editor: Editor, places: readonly number[]) {
  let kept = places.map((place) => editor.utils.createMappablePosition(place));
  return {
    now: () => kept.map(({ position }) => position),
    follow: () => {
      const move = ({ transaction }: { transaction: Transaction }) => {
        if (transaction.docChanged)
          kept = kept.map((place) => editor.utils.getUpdatedPosition(place, transaction).position);
      };
      editor.on('transaction', move);
      return () => {
        editor.off('transaction', move);
      };
    },
  };
}
