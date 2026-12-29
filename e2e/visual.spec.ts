import { expect, type Page } from '@playwright/test';

import { bar, begin, panel, test, text } from './helpers';

// How the editor looks. A wanted change: `pnpm test:e2e -g looks --update-snapshots`.
test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'one engine');

const ARTICLE =
  '<h2>A heading</h2><p>Some <strong>bold</strong>, <em>italic</em> and ' +
  '<a href="https://example.com">linked</a> text.</p><blockquote><p>A quote.</p></blockquote>' +
  '<ul><li><p>One</p></li><li><p>Two</p></li></ul>' +
  '<table><tbody><tr><th><p>Name</p></th><th><p>Use</p></th></tr><tr><td><p>Lipikit</p></td>' +
  '<td><p>Writing</p></td></tr></tbody></table><p>বাংলায় লিখুন।</p>';

const editor = (page: Page) => page.locator('[data-part="root"]');

async function open(page: Page, query = '') {
  await page.setViewportSize({ width: 1100, height: 900 });
  await begin(page, ARTICLE, `?visual${query}`);
  await page.evaluate(() => document.fonts.ready);
  // No caret or menu over the text: only the editor itself.
  await text(page).evaluate((element) => (element as HTMLElement).blur());
  await page.mouse.move(0, 0);
}

for (const [name, query] of [
  ['light', ''],
  ['dark', '&theme=dark'],
  ['right-to-left', '&dir=rtl'],
] as const) {
  test(`looks: ${name}`, async ({ page }) => {
    await open(page, query);
    await expect(editor(page)).toHaveScreenshot(`${name}.png`);
  });
}

test('looks: the colour panel', async ({ page }) => {
  await open(page);
  const colours = await panel(page, 'Text colour', 'Text colours');
  await expect(colours).toHaveScreenshot('colour-panel.png');
});

test('looks: the + menu', async ({ page }) => {
  await open(page);
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  await expect(page.getByRole('menu').first()).toHaveScreenshot('more-menu.png');
});

test('looks: the link window', async ({ page }) => {
  await open(page);
  await bar(page).getByRole('button', { name: 'Link', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveScreenshot('link-window.png');
});
