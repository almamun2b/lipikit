import type { KeyboardEvent } from 'react';

import { horizontalKeys } from './direction';

export function moveWithArrows(event: KeyboardEvent<HTMLElement>) {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button')];
  const index = items.indexOf(event.target as HTMLElement);
  if (index < 0) return;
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
