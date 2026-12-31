import { expect, it } from 'vitest';

import { hardToRead } from './hard-to-read';

it('names the themes a colour is hard to read in, and guesses about none', () => {
  expect(hardToRead('#111111', { dark: '#000000', light: '#ffffff' })).toEqual(['dark']);
  expect(hardToRead('#111111', { dark: 'oklch(0.2 0 0)', light: '#ffffff' })).toEqual([]);
});
