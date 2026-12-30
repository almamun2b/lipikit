import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { expect, type Page } from '@playwright/test';

import { expectNoSeriousA11yIssues, test } from './helpers';

// The bundle a page takes from a CDN, as it is published, in a plain HTML form.

const CDN = fileURLToPath(new URL('../packages/element/dist/cdn/', import.meta.url));

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>A form</title>
    <link rel="icon" href="data:," />
    <link rel="stylesheet" href="/cdn/lipikit-editor.css" />
    <script type="module" src="/cdn/lipikit-editor.js"></script>
  </head>
  <body>
    <main>
      <h1>A form</h1>
      <form>
        <label for="body">Body</label>
        <lipikit-editor id="body" name="body" preset="basic" required></lipikit-editor>
        <button>Save</button>
        <button type="reset">Reset</button>
      </form>
      <pre data-testid="sent"></pre>
    </main>
    <script>
      document.querySelector('form').addEventListener('submit', (event) => {
        event.preventDefault();
        document.querySelector('pre').textContent = new FormData(event.target).get('body');
      });
    </script>
  </body>
</html>`;

async function open(page: Page) {
  await page.route('**/cdn/**', async (route) => {
    const file = new URL(route.request().url()).pathname.replace('/cdn/', '');
    await route.fulfill({
      body: await readFile(`${CDN}${file}`),
      contentType: file.endsWith('.css') ? 'text/css' : 'text/javascript',
    });
  });
  await page.route('**/form.html', (route) =>
    route.fulfill({ body: PAGE, contentType: 'text/html' }),
  );
  await page.goto('/form.html');
  await expect(page.getByRole('textbox', { name: 'Body' })).toBeVisible();
}

test('works as a field of a plain form: required, sent and reset', async ({ page }) => {
  await open(page);
  const sent = page.getByTestId('sent');
  const valid = () => page.evaluate(() => document.querySelector('form')?.checkValidity() ?? false);
  expect(await valid()).toBe(false);
  await page.getByRole('textbox', { name: 'Body' }).click();
  await page.keyboard.type('Sent from plain HTML');
  await page.getByRole('toolbar').getByRole('button', { name: 'Bold' }).click();
  // The button hands the focus back with the next frame.
  await expect(page.getByRole('textbox', { name: 'Body' })).toBeFocused();
  await page.keyboard.type(' today');
  await expect.poll(valid).toBe(true);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(sent).toHaveText('<p>Sent from plain HTML<strong> today</strong></p>');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByRole('textbox', { name: 'Body' })).toHaveText('');
  await expectNoSeriousA11yIssues(page, 'form');
});

test('loads the emoji only when they are asked for', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(new URL(request.url()).pathname));
  await open(page);
  expect(asked.filter((path) => path.includes('emoji'))).toEqual([]);
  await page.locator('lipikit-editor').evaluate((element) => {
    element.setAttribute('preset', 'blog');
  });
  await page.getByRole('button', { name: 'Insert and more tools' }).click();
  await page.getByRole('menuitem', { name: 'Emoji' }).click();
  await expect(page.getByRole('button', { name: 'rocket', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Smileys' })).toBeVisible();
  expect(asked.some((path) => path.includes('emoji'))).toBe(true);
});

test('takes your own option and stores files before the form is sent', async ({ page }) => {
  await open(page);
  await page.addScriptTag({
    type: 'module',
    content: `
      import { insertMedia } from '/cdn/lipikit-editor.js';
      document.querySelector('lipikit-editor').options = {
        toolbar: 'bold | image',
        adapters: { media: { uploadOn: 'save', upload: async () => ({ src: '/stored.png' }) } },
        toolOptions: {
          image: [{
            id: 'library',
            label: 'From our media',
            run: ({ editor }) => insertMedia(editor, 'image', { src: '/ours.png', alt: 'Ours' }),
          }],
        },
      };`,
  });
  await page.getByRole('button', { name: 'More ways to add an image' }).click();
  await page.getByRole('menuitem', { name: 'From our media' }).click();
  await expect(page.getByRole('textbox').locator('img[alt="Ours"]')).toBeAttached();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Image', exact: true }).click(),
  ]);
  await chooser.setFiles({ name: 'mine.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await expect(page.locator('figure[data-pending]')).toBeAttached();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByTestId('sent')).toContainText('/stored.png', { timeout: 10_000 });
  await expect(page.getByTestId('sent')).toContainText('/ours.png');
});
