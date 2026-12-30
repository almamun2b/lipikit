import { expect, type Page } from '@playwright/test';

import { bar, begin, expectNoSeriousA11yIssues, stored, test, text } from './helpers';

// Comments, the AI assistant and writing together.

const menu = async (page: Page, ...names: string[]) => {
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  for (const name of names) await page.getByRole('menuitem', { name, exact: true }).click();
};

// Home and End don't move the cursor in every emulated browser; select-all does everywhere.
const selectAllOf = async (page: Page) => {
  await text(page).locator('p').first().click();
  await page.keyboard.press('ControlOrMeta+a');
};

test('words are commented on, answered and resolved', async ({ page }) => {
  await begin(page, '<p>Check this claim</p>', '?plugins');
  await selectAllOf(page);
  await menu(page, 'Comment');
  const dialog = page.getByRole('dialog', { name: 'Comment' });
  await dialog.getByLabel('Your comment').fill('Source?');
  await dialog.getByRole('button', { name: 'Add comment' }).click();
  await stored(page, /<span class="comment" data-comment="[\w-]+">Check this claim<\/span>/);

  const panel = page.getByRole('complementary', { name: 'Comments' });
  await expect(panel).toContainText('Source?');
  await panel.getByRole('textbox', { name: 'Reply' }).fill('Added.');
  await panel.getByRole('button', { name: 'Send' }).click();
  await expect(panel).toContainText('Added.');
  await expectNoSeriousA11yIssues(page, 'comments');
  await panel.getByRole('button', { name: 'Resolve' }).click();
  await expect(panel).toContainText('No comments yet');
  await panel.getByRole('button', { name: 'Close comments' }).click();
  await expect(panel).toHaveCount(0);
});

test('the assistant’s answer is reviewed before it replaces the words', async ({ page }) => {
  await begin(page, '<p>rough words</p>', '?plugins');
  await selectAllOf(page);
  await menu(page, 'AI assistant', 'Improve writing');
  const dialog = page.getByRole('dialog', { name: 'Review the answer' });
  await expect(dialog.getByLabel('Answer')).toHaveValue('Better: rough words');
  await dialog.getByLabel('Answer').fill('Smooth words');
  await dialog.getByRole('button', { name: 'Use this' }).click();
  await stored(page, '<p>Smooth words</p>');
});

test('two people write one text and see each other', async ({ page, context }) => {
  const room = `?collab=r${Date.now()}${Math.random().toString(36).slice(2)}`;
  await page.goto(`/${room}&user=Ana`);
  await expect(text(page)).toContainText('Written together');
  const other = await context.newPage();
  await other.goto(`/${room}&user=Bo`);
  await expect(text(other)).toContainText('Written together');

  await text(page).locator('p').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' by Ana');
  await expect(text(other)).toContainText('Written together by Ana');
  await expect(other.locator('.collaboration-carets__label')).toHaveText('Ana');
  const here = other.getByRole('list', { name: 'People here' });
  await expect(here.getByRole('listitem')).toHaveCount(2);
  await expect(here.getByTitle('Bo (you)')).toBeVisible();
  await expectNoSeriousA11yIssues(other, 'people');

  // At the very start of the line.
  await text(other)
    .locator('p')
    .click({ position: { x: 1, y: 8 } });
  await other.keyboard.type('Bo: ');
  await stored(page, '<p>Bo: Written together by Ana</p>');
  await other.close();
});

test('suggested changes are typed, shown and accepted', async ({ page }) => {
  await begin(page, '<p>The quick fox</p>', '?plugins');
  await text(page).locator('p').click();
  await menu(page, 'Suggest changes');
  await text(page)
    .locator('p')
    .click({ position: { x: 1, y: 8 } });
  await page.keyboard.type('So. ');
  await stored(page, />So\. <\/ins>The quick fox<\/p>/);

  await page.keyboard.press('Delete');
  await page.keyboard.press('Delete');
  await page.keyboard.press('Delete');
  await stored(page, />The<\/del> quick fox<\/p>/);
  await expectNoSeriousA11yIssues(page, 'suggestions');

  await menu(page, 'Accept all changes');
  await stored(page, '<p>So.  quick fox</p>');
});
