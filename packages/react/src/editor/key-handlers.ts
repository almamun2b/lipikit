import { isPainting, type Editor, type Kit } from '@lipikit/core';
import type { KeyboardEvent } from 'react';

/** The keys that work anywhere in the editor, not only in the text. */
export function keyHandlers(
  kit: Kit,
  editor: Editor | null,
  fullscreen: boolean,
  toggleFullscreen: () => void,
) {
  // On the way down: the editor itself uses up every Escape it gets.
  const onEscape = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !fullscreen || !editor || isPainting(editor)) return;
    const { target, currentTarget } = event;
    const busy =
      (target instanceof Element && target.closest('dialog, [role="search"]')) ||
      currentTarget.querySelector(
        'dialog[open], [data-part="popover"], [data-part="menu"], [data-part="suggestion-menu"]',
      );
    if (busy) return;
    event.preventDefault();
    event.stopPropagation();
    toggleFullscreen();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || !editor) return;
    if (event.target instanceof Element && event.target.closest('dialog')) return;
    if (event.altKey && event.key === 'F10') {
      const bar = event.currentTarget.querySelector('[data-part="toolbar"]');
      const first = bar?.querySelector<HTMLElement>('[tabindex="0"]');
      if (first) event.preventDefault();
      first?.focus();
      return;
    }
    const found = kit.toolForKey(event.nativeEvent, editor.isEditable);
    if (!found) return;
    const state = kit.toolState(found.id, editor);
    if (!state) return;
    event.preventDefault();
    const search = event.currentTarget.querySelector<HTMLElement>('[role="search"] input');
    if (found.id === 'find' && search) search.focus();
    else if (!state.disabled) state.run();
  };

  return { onEscape, onKeyDown };
}
