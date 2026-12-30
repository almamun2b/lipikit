import { storedHTML, type ContentConfig, type Editor } from '@lipikit/core';
import { useCallback, useEffect, useRef } from 'react';

/** Asks before the page is left with changes that `markSaved` was not called for. */
export function useLeaveWarning(editor: Editor | null, content: ContentConfig, on: boolean) {
  const saved = useRef<string | null>(null);
  const markSaved = useCallback(() => {
    saved.current = editor && !editor.isDestroyed ? storedHTML(content, editor) : null;
  }, [editor, content]);

  useEffect(() => {
    if (!on || !editor) return;
    saved.current ??= storedHTML(content, editor);
    const ask = (event: BeforeUnloadEvent) => {
      const waiting = editor.view.dom.querySelector('[data-pending]');
      if (waiting || storedHTML(content, editor) !== saved.current) event.preventDefault();
    };
    // Only once something changed: a page that listens is not kept for the Back button.
    const changed = () => {
      window.addEventListener('beforeunload', ask);
    };
    editor.on('update', changed);
    return () => {
      editor.off('update', changed);
      window.removeEventListener('beforeunload', ask);
    };
  }, [editor, content, on]);

  return markSaved;
}
