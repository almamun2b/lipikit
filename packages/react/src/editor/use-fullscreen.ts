import { useEffect } from 'react';

/**
 * Lays the editor over the whole page. It uses the top layer where the browser has one, keeps
 * the focus inside, and stops the page behind from scrolling.
 */
export function useFullscreen(element: HTMLElement | null, on: boolean) {
  useEffect(() => {
    if (!element || !on) return;
    const page = document.documentElement;
    const before = page.style.overflow;
    page.style.overflow = 'hidden';
    const popover = typeof element.showPopover === 'function';
    if (popover) {
      element.setAttribute('popover', 'manual');
      element.showPopover();
    }
    const keep = ({ target }: FocusEvent) => {
      if (!(target instanceof Node) || element.contains(target)) return;
      if (target instanceof Element && target.closest('dialog[open]')) return;
      element.querySelector<HTMLElement>('[role="textbox"]')?.focus();
    };
    document.addEventListener('focusin', keep);
    return () => {
      document.removeEventListener('focusin', keep);
      page.style.overflow = before;
      if (popover) {
        // Gone already when the editor itself is being removed.
        if (element.isConnected) element.hidePopover();
        element.removeAttribute('popover');
      }
    };
  }, [element, on]);
}
