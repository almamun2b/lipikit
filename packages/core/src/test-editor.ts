import { afterEach } from 'vitest';

import { createKit, createLipikitEditor, type LipikitOptions } from './kernel/kit';

const open: ReturnType<typeof createLipikitEditor>[] = [];
afterEach(() => {
  for (const editor of open.splice(0)) editor.destroy();
});

/** An editor for one test; it is closed when the test ends. */
export function setup(content = '', options: LipikitOptions = {}) {
  const kit = createKit(options);
  const editor = createLipikitEditor({ kit, content, element: document.createElement('div') });
  open.push(editor);
  return { kit, editor };
}

export const make = (content?: string, options?: LipikitOptions) => setup(content, options).editor;
