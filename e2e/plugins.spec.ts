import { expect, type Page } from '@playwright/test';

import { bar, begin, expectNoSeriousA11yIssues, stored, test, text } from './helpers';

// The plugins that are added by name: formulas and Markdown.

const insert = async (page: Page, name: string) => {
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
};

test('a formula is written, drawn, refused when wrong and changed by a click', async ({ page }) => {
  await begin(page, '<p>Energy </p>', '?plugins');
  await text(page).locator('p').click();
  await page.keyboard.press('End');
  await insert(page, 'Formula');
  const dialog = page.getByRole('dialog', { name: 'Add formula' });
  const field = dialog.getByLabel('Formula in LaTeX');
  await field.fill('\\frac{');
  await dialog.getByRole('button', { name: 'Add formula' }).click();
  await expect(dialog.getByRole('alert')).toContainText(/expected/i);
  await field.fill('E = mc^2');
  await expectNoSeriousA11yIssues(page, 'formula window');
  await field.press('ControlOrMeta+Enter');
  await stored(page, '<span data-latex="E = mc^2" data-type="inline-math"></span>');
  await expect(text(page).locator('.katex')).toBeVisible();

  await text(page).locator('.katex').click();
  const change = page.getByRole('dialog', { name: 'Change formula' });
  await expect(change.getByLabel('Formula in LaTeX')).toHaveValue('E = mc^2');
  await change.getByLabel('Formula in LaTeX').fill('a^2');
  await change.getByRole('button', { name: 'Change formula' }).click();
  await stored(page, 'data-latex="a^2"');
});

test('Markdown is inserted from its window', async ({ page }) => {
  await begin(page, '<p></p>', '?plugins');
  await text(page).locator('p').click();
  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  await page.getByRole('menuitem', { name: 'Markdown', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Insert Markdown' }).click();
  const dialog = page.getByRole('dialog', { name: 'Insert Markdown' });
  await dialog.getByLabel('Markdown text').fill('## Heading\n\n- **one**\n- two');
  await dialog.getByRole('button', { name: 'Insert' }).click();
  await stored(
    page,
    '<h2>Heading</h2><ul><li><p><strong>one</strong></p></li><li><p>two</p></li></ul>',
  );
});

test('pasted Markdown is formatted, and the text can be downloaded as Markdown', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'firefox', 'Firefox ignores the data of a made-up paste');
  await begin(page, '<p></p>', '?plugins');
  await text(page).locator('p').click();
  await text(page).evaluate((element) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '# Title\n\nSome **bold** words.');
    element.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }),
    );
  });
  await stored(page, '<h1>Title</h1><p>Some <strong>bold</strong> words.</p>');

  await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
  await page.getByRole('menuitem', { name: 'Markdown', exact: true }).click();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: 'Download as Markdown' }).click(),
  ]);
  expect(file.suggestedFilename()).toBe('document.md');
  const chunks: Buffer[] = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk as Buffer);
  expect(Buffer.concat(chunks).toString()).toBe('# Title\n\nSome **bold** words.');
});

test('page view shows where pages end, and printing shows the text alone', async ({ page }) => {
  const long = Array.from({ length: 60 }, (_, i) => `<p>Line ${i + 1}</p>`).join('');
  await begin(page, `<p>Start</p><div class="page-break"></div>${long}`, '?plugins');
  await insert(page, 'Page view');
  const sheet = page.locator('.lipikit-content[data-page-view]');
  await expect(sheet).toBeVisible();
  await expect(page.locator('.lipikit-page-guide').first()).toHaveAttribute('data-label', 'Page 2');
  await expect.poll(() => page.locator('.lipikit-page-guide').count()).toBeGreaterThan(1);
  await expectNoSeriousA11yIssues(page, 'page view');
  await insert(page, 'Page view');
  await expect(sheet).toHaveCount(0);

  await insert(page, 'Print or save as PDF');
  const frame = page.locator('iframe[data-lipikit-print]');
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute(
    'srcdoc',
    /<div class="lipikit-content" dir="auto"><p>Start<\/p>/,
  );
});

test('the text is downloaded as a Word file, which opens again', async ({ page }) => {
  await begin(
    page,
    '<h2>Report</h2><p>Some <strong>bold</strong> words.</p><ul><li><p>one</p></li></ul>',
    '?plugins',
  );
  const tool = async (name: string) => {
    await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
    await page.getByRole('menuitem', { name: 'Word', exact: true }).click();
    return page.getByRole('menuitem', { name });
  };
  const download = await tool('Download as Word');
  const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
  expect(file.suggestedFilename()).toBe('document.docx');
  const path = await file.path();

  await text(page).locator('h2').click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  const open = await tool('Open a Word file');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), open.click()]);
  await chooser.setFiles(path);
  await stored(page, '<h2>Report</h2><p>Some <strong>bold</strong> words.</p><ul>');
});
