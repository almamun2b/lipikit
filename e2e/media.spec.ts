import { expect, type Page } from '@playwright/test';

import { bar, begin, expectNoSeriousA11yIssues, stored, test, text } from './helpers';

const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpBtwAAAABJRU5ErkJggg==';

const fromUrl = async (page: Page, kind: 'Image' | 'Video' | 'Audio', address: string) => {
  const more = {
    Image: 'More ways to add an image',
    Video: 'More ways to add a video',
    Audio: 'More ways to add audio',
  }[kind];
  const arrow = bar(page).getByRole('button', { name: more, exact: true });
  if (await arrow.count()) await arrow.click();
  else {
    await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
    await page.getByRole('menuitem', { name: kind, exact: true }).click();
  }
  await page.getByRole('menuitem', { name: 'Insert from URL' }).filter({ visible: true }).click();
  const dialog = page.getByRole('dialog', { name: `${kind} from URL` });
  await dialog.getByLabel(`${kind} address`).fill(address);
  if (kind === 'Image') await dialog.getByLabel('Alt text (description)').fill('A picture');
  await dialog.getByRole('button', { name: 'Insert' }).click();
  await expect(dialog).toBeHidden();
};

test('video pages become players, and audio and pictures come by address', async ({
  page,
  isMobile,
}) => {
  test.skip(Boolean(isMobile), 'the tools are inside the + menu, tried by the other tests');
  await page.route(/^https:\/\//, (route) => route.fulfill({ body: '' }));
  await begin(page, '<p></p>');
  await fromUrl(page, 'Video', 'https://youtu.be/dQw4w9WgXcQ');
  await stored(page, 'src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
  await begin(page, '<p></p>');
  await fromUrl(page, 'Video', 'https://vimeo.com/76979871');
  await stored(page, 'src="https://player.vimeo.com/video/76979871"');
  await begin(page, '<p></p>');
  await fromUrl(page, 'Audio', 'https://example.com/episode.mp3');
  await stored(page, /<audio[^>]*src="https:\/\/example\.com\/episode\.mp3"/);
});

test('a picture dropped on the text is uploaded and stored', async ({ page }) => {
  await begin(page, '<p>Drop here</p>');
  const data = await page.evaluateHandle((base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const transfer = new DataTransfer();
    transfer.items.add(new File([bytes], 'dot.png', { type: 'image/png' }));
    return transfer;
  }, PIXEL);
  const box = (await text(page).locator('p').boundingBox())!;
  await text(page)
    .locator('p')
    .dispatchEvent('drop', {
      dataTransfer: data,
      clientX: box.x + 5,
      clientY: box.y + 5,
    });
  await stored(page, /<img[^>]*src="\/uploads\/[^"]+"[^>]*alt=""/);
});

test('a picked file is uploaded, shown and stored', async ({ page }) => {
  await begin(page, '<p></p>');
  const chooser = page.waitForEvent('filechooser');
  const button = bar(page).getByRole('button', { name: 'Image', exact: true });
  if (await button.count()) await button.click();
  else {
    await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
    await page.getByRole('menuitem', { name: 'Image', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Upload from device' }).click();
  }
  await (
    await chooser
  ).setFiles({
    name: 'dot.png',
    mimeType: 'image/png',
    buffer: Buffer.from(PIXEL, 'base64'),
  });
  await expect(text(page).locator('figure img')).toBeVisible();
  await stored(page, /<img[^>]*src="\/uploads\//);
});

test('a picture is sized by dragging a corner, keeping its shape', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'on a phone the width and height fields are used');
  // Not at the start of the text: a picture there is selected already, and its menu comes over it.
  await begin(
    page,
    '<p>Start</p><figure data-kind="mediaImage"><img src="/pictures/wide.svg" alt="Books" width="400" height="250"></figure><p>End</p>',
  );
  const picture = text(page).locator('figure img');
  await picture.click();
  const grip = page.locator('[data-part="resize"] [data-grip="se"]');
  await expect(grip).toBeVisible();
  const from = (await grip.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x - 60, from.y - 38, { steps: 8 });
  await page.mouse.up();
  await stored(page, /width="2\d\d" height="1\d\d"/);
});

test('the library is offered only with an adapter for it', async ({ page }) => {
  await begin(page, '<p></p>');
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  await expect(page.getByRole('menuitem', { name: /media library/ })).toHaveCount(0);
});

test('a picture is cropped and turned, and uploaded as a new file', async ({ page }) => {
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 40;
    canvas.height = 20;
    canvas.getContext('2d')!.fillRect(0, 0, 40, 20);
    return canvas.toDataURL('image/png').split(',')[1]!;
  });
  await page.route('**/pictures/photo.png', (route) =>
    route.fulfill({ contentType: 'image/png', body: Buffer.from(png, 'base64') }),
  );
  await begin(
    page,
    '<figure data-kind="mediaImage"><img src="/pictures/photo.png" alt="Ink" width="40" height="20"></figure><p>End</p>',
  );
  await text(page).locator('figure img').click();
  await page.getByRole('button', { name: 'Crop and rotate' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit picture' });
  await expect(dialog.getByText('40 × 20 pixels')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled();

  await dialog.getByRole('button', { name: 'Rotate right' }).click();
  await expect(dialog.getByText('20 × 40 pixels')).toBeVisible();
  await dialog.getByRole('combobox', { name: 'Shape of the crop' }).selectOption('1:1');
  await expect(dialog.getByText('20 × 20 pixels')).toBeVisible();
  await dialog.getByRole('application', { name: 'Part to keep' }).focus();
  for (let i = 0; i < 25; i += 1) await page.keyboard.press('Shift+ArrowLeft');
  await expect(dialog.getByText('15 × 15 pixels')).toBeVisible();
  await expectNoSeriousA11yIssues(page, 'image editor');
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await expect(dialog).toBeHidden();

  await stored(page, /<img[^>]*src="\/uploads\/[^"]+"[^>]*width="40" height="40"/);
  await stored(page, 'alt="Ink"');
  await expect
    .poll(() =>
      text(page)
        .locator('figure img')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBe(15);
});

test('the menu of a picture lies over its handles', async ({ page }) => {
  await begin(
    page,
    '<figure data-kind="mediaImage"><img src="/pictures/wide.svg" alt="Books" width="240" height="150"></figure><p>End</p>',
  );
  await text(page).locator('figure img').click();
  const menu = page.locator('[data-part="bubble-menu"]:visible');
  await expect(menu).toBeVisible();
  expect(
    await menu.evaluate((element) => {
      const [grips, place] = [document.querySelector('.lipikit-resize')!, element];
      const shared = (node: Element) => Number(getComputedStyle(node).zIndex);
      return getComputedStyle(place).position !== 'static' && shared(place) > shared(grips);
    }),
  ).toBe(true);
});
