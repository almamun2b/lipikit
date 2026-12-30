import { expect } from '@playwright/test';

import { begin, stored, test, text } from './helpers';

const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self'",
].join('; ');

const STYLED =
  '<p style="text-align: center">Middle <span style="color: #ff0000">red</span></p>' +
  '<table><tbody><tr><td style="background-color: #fff3bf"><p>a</p></td></tr></tbody></table>';

test('a page that forbids inline styles loses nothing of a stored text', async ({ page }) => {
  const refused: string[] = [];
  await page.exposeFunction('refused', (what: string) => refused.push(what));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', ({ violatedDirective }) => {
      (window as unknown as { refused: (what: string) => void }).refused(violatedDirective);
    });
  });
  await page.route('http://localhost:5173/', async (route) => {
    const response = await route.fetch();
    const headers = { ...response.headers(), 'content-security-policy': POLICY };
    await route.fulfill({ response, headers });
  });
  await begin(page, STYLED);
  await text(page).getByText('Middle').click();
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  await stored(page, 'text-align: center');
  await stored(page, 'background-color: rgb(255, 243, 191)');
  await stored(page, 'color: rgb(255, 0, 0)');
  await expect(text(page).getByText('Middle')).toHaveCSS('text-align', 'center');
  expect(refused).toEqual([]);
});
