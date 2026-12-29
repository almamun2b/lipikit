import { createKit, createKolomEditor } from '@kolom-editor/core';
import { describe, expect, it } from 'vitest';

import { defaultIcons } from './icons';

describe('icons', () => {
  it('has one for every name the built-in tools, choices and blocks use', () => {
    const kit = createKit({
      adapters: {
        media: { upload: async () => ({ src: '' }), pick: async () => null },
        preview: async (html) => html,
      },
    });
    const editor = createKolomEditor({ kit, element: document.createElement('div') });
    const names = [
      ...kit.blocks.map((block) => block.icon),
      ...[...kit.tools.keys()].flatMap((id) => {
        const state = kit.toolState(id, editor);
        return state ? [state.icon, ...(state.options ?? []).map((option) => option.icon)] : [];
      }),
    ].filter((name): name is string => Boolean(name));
    expect(names.length).toBeGreaterThan(40);
    expect([...new Set(names)].filter((name) => !(name in defaultIcons))).toEqual([]);
  });
});
