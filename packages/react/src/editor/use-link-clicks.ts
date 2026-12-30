import { isSafeHref, type ContentConfig, type Editor } from '@lipikit/core';
import { useEffect } from 'react';

import { openLink } from './open-link';

/** Ctrl or ⌘ and a click opens the link instead of placing the cursor in it. */
export function useLinkClicks(editor: Editor | null, content: ContentConfig, editable: boolean) {
  useEffect(() => {
    if (!editor || !editable) return;
    const element = editor.view.dom;
    const follow = (event: MouseEvent) => {
      if (!(event.ctrlKey || event.metaKey) || !(event.target instanceof Element)) return;
      const href = event.target.closest('a[href]')?.getAttribute('href');
      if (!href || !isSafeHref(content, href)) return;
      event.preventDefault();
      openLink(editor, href);
    };
    element.addEventListener('click', follow);
    return () => {
      element.removeEventListener('click', follow);
    };
  }, [editor, editable, content]);
}
