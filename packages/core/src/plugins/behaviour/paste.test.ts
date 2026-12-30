import { describe, expect, it } from 'vitest';

import { dropForeignStyles } from '../../index';

describe('paste', () => {
  it('leaves the colours of other pages behind on paste, and keeps its own', () => {
    expect(dropForeignStyles('<p style="color: red; text-align: center">a</p>')).toBe(
      '<p style="text-align: center;">a</p>',
    );
    const own = '<p data-pm-slice="1 1 []" style="color: red">a</p>';
    expect(dropForeignStyles(own)).toBe(own);
  });
});
