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

// WebKit's words for a refused style; the test itself looks at what was refused.
test.use({ alsoExpected: /^Refused to apply a stylesheet/ });

test('a page that forbids inline styles loses nothing of a stored text', async ({
  page,
  browserName,
}) => {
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
  // Every browser sets the `style` of stored HTML aside while it is read, and the editor puts it
  // back. WebKit alone also reports that; no `<style>` may be refused in any of them.
  const reported = browserName === 'webkit' ? ['style-src-attr'] : [];
  expect(refused.filter((what) => !reported.includes(what))).toEqual([]);
});
