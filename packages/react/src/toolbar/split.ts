export interface BarItem {
  id: string;
  /** Width in px, gap not counted. */
  width: number;
  /** Items of one group sit together; a divider stands between groups. */
  group: number;
  pinned?: boolean;
  /** Gets a place only when the others have theirs. */
  late?: boolean;
  /** Stands at the right end. */
  end?: boolean;
}

export interface Room {
  available: number;
  /** Space between two items. */
  gap: number;
  divider: number;
  /** Width of the `+` button; 0 when there is none. */
  more: number;
}

/**
 * One row only: pinned items always stay, the others are taken in order while they fit (those
 * marked `late` after the rest), and the `+` button is last. Everything else is hidden, and
 * belongs in the `+` menu. An unmeasured bar (0 wide) shows everything.
 */
export function splitRow(items: readonly BarItem[], { available, gap, divider, more }: Room) {
  const all = () => ({ shown: new Set(items.map((item) => item.id)), hidden: [] as string[] });
  if (available <= 0) return all();
  const widthOf = (chosen: ReadonlySet<BarItem>) => {
    const list = items.filter((item) => chosen.has(item));
    const groups = new Set(list.map((item) => item.group)).size;
    return (
      list.reduce((sum, item) => sum + item.width, 0) +
      Math.max(0, groups - 1) * (divider + gap) +
      Math.max(0, list.length - 1) * gap +
      (more ? more + gap : 0)
    );
  };
  if (widthOf(new Set(items)) <= available) return all();

  const chosen = new Set(items.filter((item) => item.pinned));
  const rest = items.filter((item) => !item.pinned);
  const order = [
    ...rest.filter((item) => item.end),
    ...rest.filter((item) => !item.end && !item.late),
    ...rest.filter((item) => !item.end && item.late),
  ];
  for (const item of order) {
    const next = new Set(chosen).add(item);
    if (widthOf(next) <= available) chosen.add(item);
    // The order matters: nothing later may jump the queue.
    else if (!item.end) break;
  }
  return {
    shown: new Set([...chosen].map((item) => item.id)),
    hidden: items.filter((item) => !chosen.has(item)).map((item) => item.id),
  };
}
