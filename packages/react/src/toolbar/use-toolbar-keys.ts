import { useEffect, type KeyboardEvent, type RefObject } from 'react';

import { horizontalKeys } from '../ui/direction';

const ITEMS = 'button:not(:disabled), input:not(:disabled)';

/**
 * Whether a key in a field leaves it: a field just arrived in has its text selected; after
 * that the arrows move the caret until it has nowhere left to go.
 */
function leaves({ selectionStart, selectionEnd, value }: HTMLInputElement, forward: boolean) {
  if (selectionStart === 0 && selectionEnd === value.length) return true;
  const edge = forward ? value.length : 0;
  return selectionStart === edge && selectionEnd === edge;
}

/** The toolbar is one tab stop; arrows, Home and End move inside it (WAI-ARIA toolbar pattern). */
export function useToolbarKeys(ref: RefObject<HTMLElement | null>, onLeave?: () => void) {
  const items = () =>
    [...(ref.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])].filter(
      (item) => !item.closest('[hidden]'),
    );

  useEffect(() => {
    const all = items();
    const current = all.find((item) => item.tabIndex === 0) ?? all[0];
    for (const item of all) item.tabIndex = item === current ? 0 : -1;
  });

  return (event: KeyboardEvent) => {
    const all = items();
    const index = all.indexOf(event.target as HTMLElement);
    if (event.key === 'Escape' && index >= 0 && onLeave) {
      event.preventDefault();
      onLeave();
      return;
    }
    const { onward, back } = horizontalKeys(ref.current);
    const next = {
      [onward]: index + 1,
      [back]: index - 1,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (index < 0 || next === undefined) return;
    if (
      event.target instanceof HTMLInputElement &&
      !leaves(event.target, event.key === onward || event.key === 'End')
    )
      return;
    event.preventDefault();
    const target = all[(next + all.length) % all.length];
    for (const item of all) item.tabIndex = item === target ? 0 : -1;
    target?.focus();
  };
}
