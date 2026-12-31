import type { Editor } from '@tiptap/core';

import { colorOf, fontSizeOf, type ContentConfig } from '../../content';
import type { ToolContext } from '../../kernel/types';

import { STARTING_COLOR } from './colors';

/** The text colour the button puts on: the last one chosen. */
export const lastInk = ({ memory, content }: ToolContext) =>
  memory.get(
    'ink',
    content.textColors[1]?.value ?? content.textColors[0]?.value ?? STARTING_COLOR.ink,
  );
/** The highlight the button puts on; null is the site's own. */
export const lastMark = ({ memory }: ToolContext) => memory.get<string | null>('mark', null);

export function setTextColor(context: ToolContext, color: string | null) {
  const chain = context.editor.chain().focus();
  if (color === null) return chain.unsetColor().run();
  context.memory.set('ink', color);
  return chain.setColor(color).run();
}

/** `""` is the site's own highlight and `null` takes it off. */
export function setHighlight(context: ToolContext, color: string | null) {
  const chain = context.editor.chain().focus();
  if (color === null) return chain.unsetHighlight().run();
  context.memory.set('mark', color || null);
  return chain.setMark('highlight', { color: color || null }).run();
}

export const colorAtCursor = (content: ContentConfig, editor: Editor, use: 'ink' | 'mark') =>
  colorOf(content, use, editor.getAttributes(use === 'ink' ? 'textStyle' : 'highlight').color);

/** The size at the cursor: the one set on the text, else the size of the block it is in. */
export function fontSizeAtCursor(content: ContentConfig, editor: Editor): number | null {
  const set = fontSizeOf(content, editor.getAttributes('textStyle').fontSize);
  if (set !== null) return set;
  try {
    const { node } = editor.view.domAtPos(editor.state.selection.from);
    const element = node instanceof Element ? node : node.parentElement;
    const px = element ? Number.parseFloat(getComputedStyle(element).fontSize) : Number.NaN;
    return Number.isNaN(px) ? null : Math.round(px * 10) / 10;
  } catch {
    return null;
  }
}

/** Sets the size on the selection, or removes it (`null`) so the block's own size applies again. */
export function setFontSize(context: ToolContext, size: number | null, focus = true) {
  const { min, max } = context.content.fontSize;
  const chain = focus ? context.editor.chain().focus() : context.editor.chain();
  if (size === null) return chain.unsetFontSize().run();
  const fitted = Math.min(max, Math.max(min, Math.round(size * 10) / 10));
  return chain.setFontSize(`${fitted}px`).run();
}

/** Sets the font on the selected text (or what is typed next); `""` takes it off. */
export function setFont({ editor }: ToolContext, stack: string) {
  const chain = editor.chain().focus();
  return stack ? chain.setFontFamily(stack).run() : chain.unsetFontFamily().run();
}
