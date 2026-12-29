import { expect, type Page } from '@playwright/test';

import { bar, begin, stored, test, text } from './helpers';

// Pictures, videos and sounds: how they get in and how they are sized.

/** A real 1×1 PNG. */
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
  // Nothing is fetched from outside.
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
  await stored(page, /<img[^>]*src="blob:[^"]+"[^>]*alt="dot"/);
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
  await stored(page, /<img[^>]*src="blob:/);
});

test('a picture is sized by dragging a corner, keeping its shape', async ({ page, isMobile }) => {
  test.skip(Boolean(isMobile), 'on a phone the width and height fields are used');
  await begin(
    page,
    '<figure data-kind="mediaImage"><img src="/pictures/wide.svg" alt="Books" width="400" height="250"></figure><p>End</p>',
  );
  const picture = text(page).locator('figure img');
  await picture.click();
  const grip = page.locator('[data-part="resize"] [data-grip="se"]');
  await expect(grip).toBeVisible();
  const from = (await grip.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  // A centred picture grows and shrinks on both sides: twice what the pointer moves.
  await page.mouse.move(from.x - 60, from.y - 38, { steps: 8 });
  await page.mouse.up();
  await stored(page, /width="2\d\d" height="1\d\d"/);
});

test('the library is offered only with an adapter for it', async ({ page }) => {
  await begin(page, '<p></p>');
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  await expect(page.getByRole('menuitem', { name: /media library/ })).toHaveCount(0);
});
