import { EditorContent } from '@tiptap/react';

import { useLipikit } from './context';

/** The text itself, in a box that scrolls. */
export function LipikitContent() {
  const { editor, part, setScroller } = useLipikit();
  return (
    // Bubble menus are placed beside the scrolling box, inside this frame.
    <div className="lipikit-frame" style={{ position: 'relative' }}>
      <div ref={setScroller} {...part('scroller')}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
