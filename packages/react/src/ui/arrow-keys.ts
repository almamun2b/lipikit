import type { KeyboardEvent } from 'react';

import { horizontalKeys } from './direction';

/** The arrow keys walk over the buttons of a grid, by row and by column; Home and End go to its ends. */
export function moveWithArrows(event: KeyboardEvent<HTMLElement>) {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button')];
  const index = items.indexOf(event.target as HTMLElement);
  if (index < 0) return;
  // As many as the browser fitted on the first line.
  const top = items[0]?.offsetTop;
  const columns = items.filter((item) => item.offsetTop === top).length;
  const { onward, back } = horizontalKeys(event.currentTarget);
  const next = {
    [onward]: index + 1,
    [back]: index - 1,
    ArrowDown: index + columns,
    ArrowUp: index - columns,
    Home: 0,
    End: items.length - 1,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  items[next]?.focus();
}
