import { describe, expect, it } from 'vitest';

import { storedHTML } from '../../index';
import { setup } from '../../test-editor';

describe('mentions', () => {
  const HTML =
    '<p>Hi <span data-id="u1" data-label="Ada" data-char="@" class="mention" data-type="mention">@Ada</span></p>';

  it('are kept as one piece, with or without a source', () => {
    const { kit, editor } = setup(HTML);
    expect(storedHTML(kit.content, editor)).toBe(HTML);
    expect(editor.getText()).toBe('Hi @Ada');
    expect(editor.state.doc.firstChild?.lastChild?.type.name).toBe('mention');
  });
});
