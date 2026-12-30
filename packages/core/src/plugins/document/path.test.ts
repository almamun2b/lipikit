import type { NodeSelection } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';

import { elementPath } from '../../index';
import { setup } from '../../test-editor';

describe('the path to the cursor', () => {
  it('names the blocks from the outside in', () => {
    const { editor } = setup('<blockquote><ul><li><p>a</p></li></ul></blockquote>');
    editor.commands.setTextSelection(5);
    expect(elementPath(editor).map((step) => step.label)).toEqual([
      'block.quote',
      'block.bulletList',
      'node.listItem',
      'block.paragraph',
    ]);
    const [quote] = elementPath(editor);
    editor.commands.setNodeSelection(quote!.pos);
    expect((editor.state.selection as NodeSelection).node.type.name).toBe('blockquote');
  });

  it('tells a heading by its level and names a selected picture', () => {
    const { editor } = setup(
      '<h3>a</h3><figure data-kind="mediaImage"><img src="/a.png"></figure>',
    );
    editor.commands.setTextSelection(1);
    expect(elementPath(editor).map((step) => step.label)).toEqual(['block.heading3']);
    editor.commands.setNodeSelection(3);
    expect(elementPath(editor).map((step) => step.label)).toEqual(['media.image']);
  });
});
