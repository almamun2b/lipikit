# Your own tools

One recipe in each file of [`src/recipes`](src/recipes). Each one stands alone: copy the file into your app and
change it.

| File                                                             | Teaches                                                                        |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [`01-button.tsx`](src/recipes/01-button.tsx)                     | a button with an icon and a shortcut                                           |
| [`02-toggle-mark.tsx`](src/recipes/02-toggle-mark.tsx)           | something that is on or off, and says why it can’t be used                     |
| [`03-dropdown.tsx`](src/recipes/03-dropdown.tsx)                 | a list, and a row of your own under a built-in button                          |
| [`04-form.tsx`](src/recipes/04-form.tsx)                         | a window with fields, without React                                            |
| [`05-dialog-and-panel.tsx`](src/recipes/05-dialog-and-panel.tsx) | a window, a panel and a control drawn by your components                       |
| [`06-product-card/`](src/recipes/06-product-card)                | **a whole feature**: block, button, `/` menu, two languages, server, CSS, test |
| [`07-status-item.tsx`](src/recipes/07-status-item.tsx)           | something in the line under the text                                           |
| [`08-override.tsx`](src/recipes/08-override.tsx)                 | replacing a built-in tool, its shortcut and its words                          |
| [`09-adapters.tsx`](src/recipes/09-adapters.tsx)                 | uploads, a media library and mentions                                          |

[`src/server.ts`](src/server.ts) runs on your server: it allows there what the recipes write. Without it a new
block or mark is removed when the text is stored.

```bash
pnpm install && pnpm build                 # once, from the repository root
pnpm --filter ./examples/custom-tools dev  # http://localhost:5175
```
