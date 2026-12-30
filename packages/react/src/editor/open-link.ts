import type { Editor } from '@lipikit/core';

/** Follows a link of the text: a new tab, or the place itself for `#name`. */
export function openLink(editor: Editor, href: string) {
  if (href.startsWith('#')) {
    let name = href.slice(1);
    try {
      name = decodeURIComponent(name);
    } catch {
      // Not an encoded address: taken as it is written.
    }
    const place = editor.view.dom.querySelector(`[id="${CSS.escape(name)}"]`);
    place?.scrollIntoView({ block: 'center' });
    return;
  }
  window.open(href, '_blank', 'noopener,noreferrer');
}
