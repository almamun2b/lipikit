import type { NodeSelection } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';

import { elementPath } from '../../index';
import { bn, en } from '../../i18n';
import { setup } from '../../test-editor';

import { labelKey } from './path';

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
  it('has a name in every language for each block the editor makes', () => {
    const { editor } = setup();
    for (const [name, { isBlock, isInline }] of Object.entries(editor.schema.nodes)) {
      if (['doc', 'text', 'heading', 'hardBreak'].includes(name) || !(isBlock || isInline))
        continue;
      const key = labelKey(name);
      expect(en[key as keyof typeof en], name).toBeTruthy();
      expect(bn[key as keyof typeof bn], name).toBeTruthy();
    }
  });
});
