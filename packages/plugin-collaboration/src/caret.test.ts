import { describe, expect, it } from 'vitest';

import { drawCaret } from './caret';

describe('the cursor of someone else', () => {
  it.each([
    ['#facc15', 'rgb(0, 0, 0)'],
    ['#1d4ed8', 'rgb(255, 255, 255)'],
  ])('writes the name so it can be read on %s', (color, text) => {
    const label = drawCaret(color, '<b>Ana</b>').firstElementChild as HTMLElement;
    expect(label.textContent).toBe('<b>Ana</b>');
    expect(label.style.color).toBe(text);
  });
});
