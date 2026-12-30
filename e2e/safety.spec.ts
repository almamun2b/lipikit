import { expect, type Page } from '@playwright/test';

import { bar, begin, press, settled, stored, storedIs, test, text } from './helpers';

// What was written is not lost by a slip of the hand.

const more = async (page: Page, ...names: string[]) => {
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  for (const name of names) await page.getByRole('menuitem', { name, exact: true }).click();
};

const all = async (page: Page) => {
  await text(page).locator('p').first().click();
  await page.keyboard.press('ControlOrMeta+a');
  await settled(page);
};

test('selecting out of a window with the mouse does not close it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a drag with the mouse');
  await begin(page, '<p>words</p>');
  await all(page);
  await press(page, 'Link');
  const dialog = page.getByRole('dialog', { name: 'Add a link' });
  const field = dialog.getByRole('textbox').first();
  await field.fill('https://example.com/a');
  const box = (await field.boundingBox())!;
  await page.mouse.move(box.x + 60, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(5, 5, { steps: 4 });
  await page.mouse.up();
  await expect(field).toHaveValue('https://example.com/a');
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
});

test('Enter that ends a composed word does not send a form', async ({ page }) => {
  await begin(page, '<p>words</p>');
  await all(page);
  await press(page, 'Link');
  const dialog = page.getByRole('dialog', { name: 'Add a link' });
  const field = dialog.getByRole('textbox').first();
  await field.fill('https://example.com');
  await field.evaluate((element) => {
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }),
    );
  });
  await expect(dialog).toBeVisible();
  await field.press('Enter');
  await stored(page, 'href="https://example.com"');
});

test('changed source code is not dropped without asking', async ({ page }) => {
  await begin(page, '<p>old</p>');
  await press(page, 'Source code');
  const area = page.getByRole('textbox', { name: 'HTML' });
  await area.fill('<p>new</p>');
  await area.press('Escape');
  const ask = page.getByRole('alertdialog');
  await expect(ask.getByRole('button', { name: 'Keep editing' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(area).toBeFocused();
  await expect(area).toHaveValue('<p>new</p>');
  await area.press('Escape');
  await ask.getByRole('button', { name: 'Discard' }).click();
  await expect(area).toBeHidden();
  await storedIs(page, '<p>old</p>');
});

test('the assistant changes one paragraph, and can be stopped', async ({ page }) => {
  await begin(page, '<h2>Title</h2><p>rough words</p><p>Other.</p>', '?plugins&ai=slow');
  await text(page).locator('p').first().click();
  await more(page, 'AI assistant', 'Improve writing');
  const dialog = page.getByRole('dialog', { name: 'Review the answer' });
  await expect(dialog.getByLabel('Answer')).toHaveValue(/^Better:/);
  await expect(dialog.getByRole('button', { name: 'Use this' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Stop' }).click();
  await expect(dialog.getByRole('button', { name: 'Try again' })).toBeVisible();
  await dialog.getByLabel('Answer').fill('Smooth words');
  await dialog.getByRole('button', { name: 'Use this' }).click();
  await storedIs(page, '<h2>Title</h2><p>Smooth words</p><p>Other.</p>');
});

test('deleting a conversation is asked about first', async ({ page }) => {
  await begin(page, '<p>Check this claim</p>', '?plugins');
  await all(page);
  await more(page, 'Comment');
  const dialog = page.getByRole('dialog', { name: 'Comment' });
  await dialog.getByLabel('Your comment').fill('Source?');
  await dialog.getByRole('button', { name: 'Add comment' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await panel.getByRole('button', { name: 'Delete' }).click();
  await expect(panel.getByRole('button', { name: 'Keep' })).toBeFocused();
  await panel.getByRole('button', { name: 'Delete' }).click();
  await storedIs(page, '<p>Check this claim</p>');
});

test('a narrow editor keeps its width beside the comments', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await begin(page, '<p>words</p>', '?plugins');
  await more(page, 'Comments');
  await expect(page.getByRole('complementary', { name: 'Comments' })).toBeVisible();
  expect((await text(page).boundingBox())!.width).toBeGreaterThan(300);
});

test('a dropped file that can’t be added never opens in place of the page', async ({ page }) => {
  await begin(page, '<p>words</p>');
  const prevented = await text(page)
    .locator('p')
    .evaluate((element) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(['x'], 'a.pdf', { type: 'application/pdf' }));
      const { left, top } = element.getBoundingClientRect();
      const event = new DragEvent('drop', {
        ...{ bubbles: true, cancelable: true, dataTransfer },
        ...{ clientX: left + 5, clientY: top + 5 },
      });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    });
  expect(prevented).toBe(true);
  // What went wrong stays until it is closed.
  const alert = page.getByRole('alert').filter({ hasText: 'a.pdf' });
  await expect(alert).toBeVisible();
  await alert.getByRole('button', { name: 'Close' }).click();
  await expect(alert).toHaveCount(0);
  await storedIs(page, '<p>words</p>');
});
