import { expect } from '@playwright/test';

import { begin, stored, test, text } from './helpers';

// Bengali and other keyboards compose a word before it is final. Chromium can play that back.

test('a composed word is one tracked change, and stays whole', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'composition is driven through the Chrome protocol');
  await begin(page, '<p>ab </p>', '?plugins');
  await text(page)
    .locator('p')
    .click({ position: { x: 1, y: 8 } });
  await page.getByRole('button', { name: 'Insert and more tools' }).click();
  await page.getByRole('menuitem', { name: 'Suggest changes', exact: true }).click();
  await expect(text(page)).toHaveAttribute('data-suggesting');

  const keyboard = await page.context().newCDPSession(page);
  for (const word of ['ব', 'বা', 'বাং', 'বাংল', 'বাংলা'])
    await keyboard.send('Input.imeSetComposition', {
      text: word,
      selectionStart: word.length,
      selectionEnd: word.length,
    });
  await keyboard.send('Input.insertText', { text: 'বাংলা' });
  await page.keyboard.type(' ok');

  await stored(page, /^<p><ins [^>]*>বাংলা ok<\/ins>ab<\/p>$/);
});
