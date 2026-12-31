import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Locator, type Page } from '@playwright/test';
import type { Editor } from '@tiptap/core';

export const test = base.extend<{ alsoExpected: RegExp | null }>({
  /** Console errors one file expects, set with `test.use`. */
  alsoExpected: [null, { option: true }],
  page: async ({ page, alsoExpected }, run) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => {
      // Thrown by WebKit's own media controls; nothing of ours uses Temporal.
      if (!error.message.startsWith('Temporal.Duration ')) problems.push(error.message);
    });
    page.on('console', (message) => {
      // Some tests ask for a file that isn't there, on purpose. And the trace recorder tries to
      // run its script in the print frame, which is sandboxed to run none.
      const expected = /^(?:Failed to load resource|Blocked script execution in 'about:srcdoc')/;
      const said = message.text();
      if (message.type() === 'error' && !expected.test(said) && !alsoExpected?.test(said))
        problems.push(message.text());
    });
    await run(page);
    expect(problems).toEqual([]);
  },
});

export const text = (page: Page) => page.getByRole('textbox', { name: 'Body' });
export const bar = (page: Page) => page.getByRole('toolbar', { name: 'Body: formatting' });
export const scroller = (page: Page) => page.locator('[data-part="scroller"]');
const html = async (page: Page) => (await page.getByTestId('output').textContent()) ?? '';

export const stored = (page: Page, part: string | RegExp) => {
  const poll = expect.poll(() => html(page));
  return part instanceof RegExp ? poll.toMatch(part) : poll.toContain(part);
};
export const storedNot = (page: Page, part: string) =>
  expect.poll(() => html(page)).not.toContain(part);
export const storedIs = (page: Page, whole: string) => expect.poll(() => html(page)).toBe(whole);

export async function settled(page: Page) {
  // Closing a window, changing the text and taking the focus back each wait for the next frame.
  await page.evaluate(async () => {
    for (let frame = 0; frame < 4; frame += 1)
      await new Promise((done) => requestAnimationFrame(done));
  });
  await expect
    .poll(() =>
      text(page).evaluate((element) => {
        const { view } = (element as unknown as { editor: Editor }).editor;
        const { selection } = view.state;
        const shown = getSelection();
        if (!('$cursor' in selection) || !view.hasFocus()) return true;
        if (!shown?.anchorNode || !shown.focusNode) return false;
        return (
          view.posAtDOM(shown.anchorNode, shown.anchorOffset) === selection.anchor &&
          view.posAtDOM(shown.focusNode, shown.focusOffset) === selection.head
        );
      }),
    )
    .toBe(true);
}

/** A row of an open menu, whether it does something, is on or off, or is one of several. */
export const row = (page: Page | Locator, name: string | RegExp) =>
  page
    .getByRole('menuitem', { name, exact: true })
    .or(page.getByRole('menuitemcheckbox', { name, exact: true }))
    .or(page.getByRole('menuitemradio', { name, exact: true }));

export async function press(page: Page, name: string, option?: { list: string; name: string }) {
  const button = bar(page).getByRole('button', { name: option?.list ?? name, exact: true });
  if (await button.count()) {
    await button.click();
    if (!option) return;
  } else {
    await bar(page).getByRole('button', { name: 'Insert and more tools' }).click();
    await row(page, name).click();
    if (!option) return;
  }
  await row(page, option.name).filter({ visible: true }).first().click();
  await expect(text(page)).toBeFocused();
}

export async function panel(page: Page, name: string, arrow: string) {
  const inBar = bar(page).getByRole('button', { name: arrow, exact: true });
  if (await inBar.count()) await inBar.click();
  else await press(page, name);
  return page.getByRole('dialog', { name: arrow });
}

export async function begin(page: Page, source: string, query = '') {
  await page.goto(`/${query}`);
  await expect(text(page)).toBeVisible();
  await press(page, 'Source code');
  const area = page.getByRole('textbox', { name: 'HTML' });
  await area.fill(source);
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(area).toBeHidden();
  await expect(text(page)).toBeFocused();
  await settled(page);
}

/**
 * Moves the caret, and waits until the editor knows. A tool gives the focus back to the text one
 * frame later and puts its old selection back with it, so that has to be over before the key.
 */
export async function caret(page: Page, key: string) {
  await settled(page);
  await page.keyboard.press(key);
  await settled(page);
}

export async function expectNoSeriousA11yIssues(page: Page, what: string) {
  const { violations } = await new AxeBuilder({ page })
    // The hidden stops with which Floating UI keeps Tab in order around an open menu.
    .exclude('[data-floating-ui-focus-guard]')
    .analyze();
  const serious = violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(({ id, nodes }) => `${what}: ${id} at ${nodes.map((n) => n.target.join(' ')).join(', ')}`);
  expect(serious).toEqual([]);
}
