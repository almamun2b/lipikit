import { describe, expect, it } from 'vitest';

import { formatHtml } from '../../../index';

describe('the source view', () => {
  it('lays out source code without changing paragraphs', () => {
    expect(formatHtml('<ul><li><p>a <strong>b</strong></p></li></ul>')).toBe(
      '<ul>\n  <li>\n    <p>a <strong>b</strong></p>\n  </li>\n</ul>',
    );
  });
});
