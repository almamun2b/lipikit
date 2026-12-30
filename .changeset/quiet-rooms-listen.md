---
'@lipikit/core': minor
'@lipikit/react': minor
'@lipikit/element': minor
'@lipikit/themes': minor
'@lipikit/plugin-collaboration': minor
---

- A card under the link at the cursor opens, copies, changes or removes it. Ctrl/⌘ + click opens a link.
- The focus mode shows only the text, and `inline` edits a text in place with a floating toolbar.
- A high contrast of 7:1 follows the system setting, or `theme.contrast`.
- `warnOnLeave` asks before the page is left with unsaved changes; `markSaved()` says they are stored.
- `Alt+F10` goes to the toolbar and Escape comes back.
- Collaboration shows who is here and whether you are connected. A plugin can keep an item of its own in
  the status line with `status`.

Fixed: colours set with `theme.tokens` now also reach the text itself, such as its links, and the drag
handle measures one block instead of all of them on every move of the mouse.
