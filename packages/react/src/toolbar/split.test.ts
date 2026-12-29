import { describe, expect, it } from 'vitest';

import { splitRow, type BarItem } from './split';

const item = (id: string, extra: Partial<BarItem> = {}): BarItem => ({
  id,
  width: 30,
  group: 0,
  ...extra,
});
const room = { gap: 0, divider: 0, more: 30 };

describe('splitRow', () => {
  const items = [
    item('a'),
    item('b', { pinned: true }),
    item('late', { late: true }),
    item('c'),
    item('full', { end: true }),
  ];

  it('shows everything while the bar is not measured or everything fits', () => {
    expect(splitRow(items, { ...room, available: 0 }).hidden).toEqual([]);
    expect(splitRow(items, { ...room, available: 500 }).hidden).toEqual([]);
  });

  it('keeps pinned tools, then the end, then the others in order, the late ones last', () => {
    const { shown, hidden } = splitRow(items, { ...room, available: 150 });
    expect([...shown].sort()).toEqual(['a', 'b', 'c', 'full']);
    expect(hidden).toEqual(['late']);
  });

  it('never lets a later tool jump the queue', () => {
    const wide = [item('a', { width: 100 }), item('b', { width: 10 })];
    expect([...splitRow(wide, { ...room, available: 80 }).shown]).toEqual([]);
  });

  it('counts the dividers between groups', () => {
    const groups = [item('a'), item('b', { group: 1 })];
    expect(splitRow(groups, { available: 70, gap: 0, divider: 11, more: 0 }).hidden).toEqual(['b']);
    expect(splitRow(groups, { available: 71, gap: 0, divider: 11, more: 0 }).hidden).toEqual([]);
  });
});
