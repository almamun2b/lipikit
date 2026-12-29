import { EditorContent } from '@tiptap/react';

import { useKolom } from './context';

/** The text itself, in a box that scrolls. */
export function KolomContent() {
  const { editor, part, setScroller } = useKolom();
  return (
    // Bubble menus are placed beside the scrolling box, inside this frame.
    <div className="kolom-frame" style={{ position: 'relative' }}>
      <div ref={setScroller} {...part('scroller')}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
