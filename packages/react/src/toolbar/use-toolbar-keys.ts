import { useEffect, type KeyboardEvent, type RefObject } from 'react';

const ITEMS = 'button:not(:disabled)';

/** The toolbar is one tab stop; arrows, Home and End move inside it (WAI-ARIA toolbar pattern). */
export function useToolbarKeys(ref: RefObject<HTMLElement | null>) {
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
    const next = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (index < 0 || next === undefined) return;
    event.preventDefault();
    const target = all[(next + all.length) % all.length];
    for (const item of all) item.tabIndex = item === target ? 0 : -1;
    target?.focus();
  };
}
