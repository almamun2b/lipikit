import { describe, expect, it } from 'vitest';

import { dateTime } from '../../index';
import { setup } from '../../test-editor';

describe('the date tool', () => {
  it('writes the chosen format in the language of the editor', () => {
    const { kit, editor } = setup('<p></p>', {
      locale: 'bn',
      plugins: [dateTime({ formats: [{ year: 'numeric' }] })],
    });
    const [option] = kit.toolState('date', editor)!.options!;
    expect(option!.label).toMatch(/^[০-৯]{4}/);
    option!.run();
    expect(editor.getText()).toBe(option!.label);
  });
});
