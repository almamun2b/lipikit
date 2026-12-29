import { expect } from '@playwright/test';

import { begin, caret, expectNoSeriousA11yIssues, press, stored, test, text } from './helpers';

// Mentions, emoji by name, the date, hidden characters, drafts and the keys.

const list = (page: Parameters<typeof begin>[0], name: string) =>
  page.getByRole('listbox', { name });

test('@ lists people and writes the chosen one', async ({ page }) => {
  await begin(page, '<p></p>');
  await page.keyboard.type('Hi @al', { delay: 20 });
  const people = list(page, 'Mentions');
  await expect(people.getByRole('option', { name: /Alan Turing/ })).toBeVisible();
  await expectNoSeriousA11yIssues(page, 'mentions');
  await page.keyboard.press('Enter');
  await expect(people).toBeHidden();
  await stored(page, /<span[^>]*data-id="u2"[^>]*>@Alan Turing<\/span>/);
  await page.keyboard.type('@zzz', { delay: 20 });
  await expect(people).toContainText('No one found');
  await page.keyboard.press('Escape');
  await expect(people).toBeHidden();
});

test(': and two letters list emoji by name', async ({ page }) => {
  await begin(page, '<p></p>');
  // A smiley is not a name.
  await page.keyboard.type(':) ');
  await expect(list(page, 'Emoji')).toBeHidden();
  await page.keyboard.type(':rocket', { delay: 20 });
  await expect(list(page, 'Emoji').getByRole('option').first()).toBeVisible();
  await page.keyboard.press('Enter');
  await stored(page, '<p>:) 🚀</p>');
});

test('the date is written where the cursor is', async ({ page }) => {
  await begin(page, '<p>Today: </p>');
  await caret(page, 'End');
  await press(page, 'Date and time');
  await page
    .getByRole('menuitem')
    .filter({ hasText: String(new Date().getFullYear()) })
    .first()
    .click();
  await stored(page, new RegExp(`Today:.*${new Date().getFullYear()}`));
});

test('hidden characters can be shown, and are never stored', async ({ page }) => {
  await begin(page, '<p>a b</p>');
  const marks = text(page).locator('.tiptap-invisible-character');
  await expect(marks).toHaveCount(0);
  await press(page, 'Show hidden characters');
  await expect(marks.first()).toBeAttached();
  await stored(page, '<p>a b</p>');
});

test('a draft comes back after the page is closed', async ({ page }) => {
  await page.goto('/?autosave=e2e');
  await text(page).click();
  await caret(page, 'ControlOrMeta+a');
  await page.keyboard.type('Never lose this');
  await expect(page.locator('[data-part="status-bar"]')).toContainText('Saved');
  await page.reload();
  const banner = page.locator('[data-part="draft-banner"]');
  await expect(banner).toContainText('unsaved draft');
  await expectNoSeriousA11yIssues(page, 'draft banner');
  await banner.getByRole('button', { name: 'Restore' }).click();
  await expect(text(page)).toHaveText('Never lose this');
  await expect(banner).toBeHidden();
});

test('Ctrl+/ lists the keys', async ({ page }) => {
  await begin(page, '<p>x</p>');
  await page.keyboard.press('ControlOrMeta+/');
  const keys = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(keys).toBeVisible();
  await expectNoSeriousA11yIssues(page, 'keyboard shortcuts');
  await page.keyboard.press('Escape');
  await expect(keys).toBeHidden();
});
