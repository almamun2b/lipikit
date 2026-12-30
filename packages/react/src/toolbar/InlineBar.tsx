import { autoUpdate, flip, offset, shift, size, useFloating } from '@floating-ui/react';
import { useEffect, useState, type ReactNode } from 'react';

import { useLipikit } from '../editor/context';

/** Long enough for the focus to pass from a window back to the text, in ms. */
const LEAVING = 120;

/** The bar of an inline editor: over the text, and only while the editor is in use. */
export function InlineBar({ children }: { children: ReactNode }) {
  const { rootElement, fullscreen, cx } = useLipikit();
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles } = useFloating({
    open,
    placement: 'top-start',
    strategy: 'fixed',
    whileElementsMounted: autoUpdate,
    elements: { reference: rootElement },
    middleware: [
      offset(8),
      flip({ padding: 8, crossAxis: false, fallbackStrategy: 'initialPlacement' }),
      // Stays in view while a long text is scrolled.
      shift({ padding: 8, crossAxis: true }),
      size({
        padding: 8,
        apply: ({ rects, elements }) => {
          const width = Math.min(Math.max(rects.reference.width, 320), window.innerWidth - 16);
          elements.floating.style.width = `${width}px`;
        },
      }),
    ],
  });

  useEffect(() => {
    if (!rootElement) return;
    let timer = 0;
    const enter = () => {
      clearTimeout(timer);
      setOpen(true);
    };
    const leave = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!rootElement.contains(document.activeElement)) setOpen(false);
      }, LEAVING);
    };
    if (rootElement.contains(document.activeElement)) enter();
    rootElement.addEventListener('focusin', enter);
    rootElement.addEventListener('focusout', leave);
    return () => {
      clearTimeout(timer);
      rootElement.removeEventListener('focusin', enter);
      rootElement.removeEventListener('focusout', leave);
    };
  }, [rootElement]);

  if (fullscreen) return children;
  if (!open) return null;
  return (
    <div
      ref={refs.setFloating}
      style={floatingStyles}
      className={cx('lipikit-inline-bar')}
      role="presentation"
      onMouseDown={(event) => {
        // A press beside a button must not take the focus out of the text.
        if (event.target instanceof HTMLElement && event.currentTarget.contains(event.target))
          if (!event.target.closest('button, input')) event.preventDefault();
      }}
    >
      {children}
    </div>
  );
}
