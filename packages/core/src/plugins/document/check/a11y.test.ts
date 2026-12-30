import { describe, expect, it } from 'vitest';

import { checkA11y } from '../../../index';
import { make } from '../../../test-editor';

describe('the accessibility check', () => {
  const backgrounds = { dark: '#000000', light: '#ffffff' };
  const rules = (html: string) =>
    checkA11y(make(html).state.doc, { backgrounds }).map((issue) => issue.rule);

  it('finds nothing in a good text', () => {
    expect(rules('<h2>A</h2><h3>B</h3><p><a href="/contact">Contact us</a></p>')).toEqual([]);
  });

  it('names each problem', () => {
    expect(
      rules(
        '<h1>Again</h1><h4>Skipped</h4><h2></h2><p><a href="/a">here</a></p>' +
          '<figure data-kind="mediaImage"><img src="https://a.com/x.png" alt=""></figure>' +
          '<table><tr><td><p>x</p></td></tr></table>' +
          '<p><span style="color: #111111">dark</span></p>',
      ),
    ).toEqual([
      'secondTitle',
      'headingSkipped',
      'emptyHeading',
      'vagueLink',
      'alt',
      'tableHeaders',
      'contrast',
    ]);
  });
});
