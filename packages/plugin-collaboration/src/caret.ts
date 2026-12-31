import { textOn } from '@lipikit/core';

/** Someone else's cursor, with their name in black or white, whichever reads better. */
export function drawCaret(color: string, name: string): HTMLElement {
  const caret = document.createElement('span');
  caret.className = 'collaboration-carets__caret';
  caret.style.borderColor = color;
  const label = document.createElement('div');
  label.className = 'collaboration-carets__label';
  label.style.backgroundColor = color;
  label.style.color = textOn(color);
  label.textContent = name;
  caret.append(label);
  return caret;
}
