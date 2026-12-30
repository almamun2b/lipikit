import { expect, type Page } from '@playwright/test';

import { bar, expectNoSeriousA11yIssues, press, settled, stored, test, text } from './helpers';

// Files of the device without any setup, and functions of your own.

const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpBtwAAAABJRU5ErkJggg==';

const begin = async (page: Page, query: string, html = '<p></p>') => {
  await page.goto(`/${query}`);
  await expect(text(page)).toBeVisible();
  await page.evaluate((source) => {
    const element = document.querySelector('.lipikit-content') as unknown as {
      editor: { commands: { setContent: (html: string, how: object) => void; focus: () => void } };
    };
    element.editor.commands.setContent(source, { emitUpdate: true });
    element.editor.commands.focus();
  }, html);
  await settled(page);
};

/** The ▾ of a tool in the bar, or its row in the `+` menu. */
const openList = async (page: Page, name: string, arrow: string) => {
  const button = bar(page).getByRole('button', { name: arrow, exact: true });
  if (await button.count()) await button.click();
  else {
    await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
    await page.getByRole('menuitem', { name, exact: true }).click();
  }
};

const choose = async (page: Page, name: string, arrow: string, file: string, mimeType: string) => {
  await openList(page, name, arrow);
  const row = page.getByRole('menuitem', { name: 'Upload from device' }).filter({ visible: true });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), row.click()]);
  await chooser.setFiles({ name: file, mimeType, buffer: Buffer.from(PIXEL, 'base64') });
};

test('a picture, a video and a sound come from the device, and are stored on save', async ({
  page,
}) => {
  await begin(page, '?upload=save');
  await choose(page, 'Image', 'More ways to add an image', 'dot.png', 'image/png');
  await choose(page, 'Video', 'More ways to add a video', 'clip.mp4', 'video/mp4');
  await choose(page, 'Audio', 'More ways to add audio', 'song.mp3', 'audio/mpeg');
  await expect(text(page).locator('figure')).toHaveCount(3);
  await expect(text(page).locator('figure img')).toHaveAttribute('src', /^blob:/);
  await expect(page.getByTestId('output')).not.toContainText('figure');

  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const saved = page.getByTestId('saved');
  await expect(saved).toContainText(/<img[^>]*alt="dot"[^]*<video[^]*<audio/);
  await expect(text(page).locator('figure[data-pending]')).toHaveCount(0);
});

test('without uploads a file is shown, marked and never lost unseen', async ({ page }) => {
  await begin(page, '?upload=none');
  await choose(page, 'Image', 'More ways to add an image', 'dot.png', 'image/png');
  const figure = text(page).locator('figure');
  await expect(figure.locator('img')).toHaveAttribute('src', /^blob:/);
  expect(
    await figure.evaluate((element) => getComputedStyle(element, '::before').content),
  ).toContain('Not uploaded yet');
  await expect(page.getByTestId('output')).not.toContainText('blob:');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByTestId('saved')).toContainText('Not saved: 1 file(s) are only in this');
});

for (const upload of ['save', 'none'])
  test(`a form with a waiting file, uploads: ${upload}`, async ({ page }) => {
    await page.goto(`/?form&upload=${upload}`);
    const post = page.getByRole('textbox', { name: 'Post' });
    await post.click();
    await page.evaluate((data) => {
      const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
      const files = new DataTransfer();
      files.items.add(new File([bytes], 'dot.png', { type: 'image/png' }));
      const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
      // Firefox leaves the files out when they are given to the constructor.
      Object.defineProperty(paste, 'clipboardData', { value: files });
      document.activeElement!.dispatchEvent(paste);
    }, PIXEL);
    await expect(post.locator('figure[data-pending] img')).toBeVisible();
    await page.getByRole('button', { name: 'Publish' }).click();
    if (upload === 'save') await expect(page.getByTestId('sent')).toContainText('alt="dot"');
    else {
      await expect(page.getByRole('alert')).toContainText('has not set up uploads');
      await expect(page.getByTestId('sent')).toHaveText('');
    }
  });

test('an option of your own opens your library and puts files in', async ({ page }) => {
  await begin(page, '?own');
  await openList(page, 'Image', 'More ways to add an image');
  await expect(page.getByRole('menuitem').filter({ visible: true }).last()).toBeVisible();
  await page.getByRole('menuitem', { name: 'From our media' }).filter({ visible: true }).click();
  const library = page.getByRole('dialog', { name: 'Media library' });
  await expect(library.getByLabel('Search your media')).toBeFocused();
  await expectNoSeriousA11yIssues(page, 'media library');
  await library.getByLabel('Search your media').fill('tall');
  await expect(library.getByRole('listitem')).toHaveCount(1);
  await library.getByLabel('Search your media').fill('');
  await library.getByRole('button', { name: 'Wide picture' }).click();
  await library.getByRole('button', { name: 'Tall picture' }).click();
  await library.getByRole('button', { name: 'Insert 2 files' }).click();
  await stored(page, /data-mediaid="m1"[^]*wide\.svg[^]*data-mediaid="m2"[^]*tall\.svg/);
  await expect(text(page)).toBeFocused();
});

test('your option is in the / menu, and your button in the bar', async ({ page }) => {
  await begin(page, '?own');
  await page.keyboard.type('/our');
  await page.getByRole('option', { name: 'From our media' }).first().click();
  const library = page.getByRole('dialog', { name: 'Media library' });
  await expect(library).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(text(page)).toHaveText('');

  await press(page, 'Media library');
  await library.getByRole('button', { name: 'Wide picture' }).click();
  await library.getByRole('button', { name: 'Insert', exact: true }).click();
  await stored(page, 'wide.svg');
});

for (const [radius, corner] of [
  ['none', '0px'],
  ['12px', '12px'],
] as const)
  test(`the corners follow radius="${radius}"`, async ({ page }) => {
    await page.goto(`/?radius=${radius}`);
    await expect(text(page)).toBeVisible();
    const corners = await page.evaluate(() => {
      const of = (part: string) =>
        getComputedStyle(document.querySelector(`[data-part="${part}"]`)!);
      return [
        of('root').borderTopLeftRadius,
        of('toolbar').borderTopLeftRadius,
        of('status-bar').borderBottomLeftRadius,
      ];
    });
    expect(corners).toEqual([corner, corner, corner]);
  });

test('a class of yours can square the corners', async ({ page }) => {
  await page.goto('/');
  await expect(text(page)).toBeVisible();
  await page.addStyleTag({ content: '@layer utilities { .rounded-none { border-radius: 0 } }' });
  const corners = await page.evaluate(() => {
    const root = document.querySelector('[data-part="root"]')!;
    root.classList.add('rounded-none');
    return [root, root.querySelector('[data-part="toolbar"]')!].map(
      (element) => getComputedStyle(element).borderTopLeftRadius,
    );
  });
  expect(corners).toEqual(['0px', '0px']);
});
