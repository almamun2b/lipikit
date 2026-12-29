---
title: Accessibility
description: 'Keyboard use, screen reader names, contrast and the accessibility checker of the Lipikit editor.'
keywords: [accessible rich text editor, WCAG, keyboard]
---

The goal is WCAG 2.2 AA.

- The toolbar is one tab stop; arrow keys, `Home` and `End` move along it.
- Every tool has an accessible name, and reports when it is on.
- Menus and dialogs close with `Escape` and give the focus back.
- Theme colours are chosen to meet AA contrast in light and dark, and a custom text colour that
  is hard to read is pointed out.
- The accessibility check tool looks at pictures, headings, links, tables and colours.

Automated checks (axe, in light and dark) run in the browser tests. They do not replace testing
with a screen reader, which has not been done yet. Please
[report](https://github.com/almamun2b/lipikit/issues) what does not work for you.

Give each editor a `label`, so a screen reader can tell them apart.
