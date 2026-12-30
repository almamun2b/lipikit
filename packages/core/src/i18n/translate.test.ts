import { describe, expect, it } from 'vitest';

import { bn } from './bn';
import { en } from './en';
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
});
