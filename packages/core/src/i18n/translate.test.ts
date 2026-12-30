import { describe, expect, it } from 'vitest';

import { bn } from './bn';
import { en } from './en';
import { dateFormat } from './dates';
import { createTranslator } from './translate';

const of = (locale: string) => createTranslator(locale, [{ en, bn }]);

describe('texts of the editor', () => {
  it('uses the language of a region, then English, then the key', () => {
    expect(of('bn-BD')('tool.bold')).toBe(bn['tool.bold']);
    expect(of('fr')('tool.bold')).toBe(en['tool.bold']);
    expect(of('en')('My own label')).toBe('My own label');
  });

  it('writes numbers as the language does', () => {
    expect(of('en')('status.words', { count: 1234 })).toContain('1,234');
    expect(of('bn')('status.words', { count: 1234 })).toContain('১,২৩৪');
    expect(of('house_style')('status.words', { count: 1234 })).toContain('1234');
  });

  it('writes dates as the language does, also for a locale with a name of your own', () => {
    const day = new Date(2026, 0, 5);
    const how = { dateStyle: 'long' } as const;
    expect(dateFormat('bn', how).format(day)).toContain('২০২৬');
    expect(dateFormat('en_US', how).format(day)).toBe('January 5, 2026');
    expect(dateFormat('acme-english-uk', how).format(day)).toContain('2026');
    expect(dateFormat('bn', how)).toBe(dateFormat('bn', { ...how }));
  });
});
