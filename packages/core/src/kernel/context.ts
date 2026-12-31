import { Extension, type Editor } from '@tiptap/core';

import { readStylesOf } from './inline-style';
import type { ToolContext, ToolMemory, UiBridge, UiFlag } from './types';

/** A bridge for an editor nobody draws: flags are remembered, dialogs do nothing. */
export function headlessBridge(): UiBridge {
  const on = new Set<UiFlag>(['spellcheck']);
  return {
    openDialog: () => undefined,
    toggle: (flag) => {
      if (on.has(flag)) on.delete(flag);
      else on.add(flag);
    },
    isOn: (flag) => on.has(flag),
    notify: (message) => {
      console.warn(`Lipikit: ${message}`);
    },
  };
}

export interface LipikitStorage {
  bridge: UiBridge;
  memory: ToolMemory;
  context: (() => ToolContext) | null;
}

declare module '@tiptap/core' {
  interface Storage {
    lipikit: LipikitStorage;
  }
}

function createMemory(): ToolMemory {
  const values = new Map<string, unknown>();
  return {
    get: <T>(key: string, fallback: T) => (values.has(key) ? (values.get(key) as T) : fallback),
    set: (key, value) => {
      values.set(key, value);
    },
  };
}

/** Holds what belongs to one editor and is not part of its document. */
export const LipikitCore = Extension.create<object, LipikitStorage>({
  name: 'lipikit',
  priority: 2000,
  addStorage: () => ({ bridge: headlessBridge(), memory: createMemory(), context: null }),
  onBeforeCreate() {
    readStylesOf(this.editor.schema);
  },
});

/** Connects whatever draws the editor. */
export function connectUi(editor: Editor, bridge: UiBridge) {
  editor.storage.lipikit.bridge = bridge;
}
