import { expect, type Page } from '@playwright/test';

import {
  bar,
  begin,
  expectNoSeriousA11yIssues,
  settled,
  stored,
  storedNot,
  test,
  text,
} from './helpers';

// What a long text is found by: contents, footnotes, anchors and sections that open.

const insert = async (page: Page, name: string) => {
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
};

test('the table of contents follows the headings', async ({ page }) => {
  await begin(page, '<p></p><h2>First part</h2><p>x</p>');
  await text(page).locator('p').first().click();
  await insert(page, 'Table of contents');
  await stored(page, '<a href="#first-part">First part</a>');
  await text(page).locator('h2').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' of two');
  await stored(page, '<a href="#first-part-of-two">First part of two</a>');
  await stored(page, '<h2 id="first-part-of-two">');
});

test('a footnote is added, changed by a double click, and removed', async ({ page }) => {
  await begin(page, '<p>Ink</p>');
  await text(page).locator('p').click();
  await page.keyboard.press('End');
  await insert(page, 'Footnote');
  const dialog = page.getByRole('dialog', { name: 'Add footnote' });
  await dialog.getByLabel('Note').fill('Black, mostly.');
  await page.keyboard.press('Enter');
  await stored(page, 'data-note="Black, mostly."');
  await stored(page, /<li id="fn-\w+"><p>Black, mostly\. /);

  await text(page).locator('sup.footnote').dblclick();
  const change = page.getByRole('dialog', { name: 'Change footnote' });
  await expect(change.getByLabel('Note')).toHaveValue('Black, mostly.');
  await change.getByLabel('Note').fill('Blue.');
  await expectNoSeriousA11yIssues(page, 'footnote window');
  await change.getByRole('button', { name: 'Change footnote' }).click();
  await stored(page, /<li id="fn-\w+"><p>Blue\. /);

  await text(page).locator('p').first().click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Backspace');
  await storedNot(page, 'footnotes');
});

test('a section is made of a line, and opens and closes', async ({ page }) => {
  await begin(page, '<p>Secret</p>');
  await text(page).locator('p').click();
  await insert(page, 'Collapsible section');
  // The heading is selected, ready to be typed over.
  await settled(page);
  await page.keyboard.type('Why');
  await stored(page, '<summary>Why</summary><div data-type="detailsContent"><p>Secret</p>');
  await expect(text(page).getByText('Secret')).toBeVisible();
  await expectNoSeriousA11yIssues(page, 'section');
  await text(page).getByRole('button', { name: 'Close the section' }).click();
  await expect(text(page).getByText('Secret')).toBeHidden();
  await storedNot(page, '<details open');
  await text(page).getByRole('button', { name: 'Open the section' }).click();
  await expect(text(page).getByText('Secret')).toBeVisible();
});

test('an anchor gets a name, and a wrong one is refused', async ({ page }) => {
  await begin(page, '<p>Here</p>');
  // Just before the first letter.
  await text(page)
    .locator('p')
    .click({ position: { x: 1, y: 8 } });
  await settled(page);
  await insert(page, 'Anchor');
  const dialog = page.getByRole('dialog', { name: 'Add anchor' });
  await dialog.getByLabel('Name').fill('no spaces here');
  await dialog.getByRole('button', { name: 'Add anchor' }).click();
  await expect(dialog.getByText('Start with a letter')).toBeVisible();
  await dialog.getByLabel('Name').fill('top');
  await page.keyboard.press('Enter');
  await stored(page, '<span class="anchor" id="top"></span>Here');
});
