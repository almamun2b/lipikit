---
slug: /accessibility
title: Accessibility
description: 'Keyboard use, screen reader names, contrast and the accessibility checker of the Lipikit editor.'
keywords: [accessible rich text editor, WCAG, keyboard]
---

The goal is WCAG 2.2 AA.

- The toolbar is one tab stop; arrow keys, `Home` and `End` move along it.
- `Alt` + `F10` goes from the text to the toolbar, and `Escape` back.
- Every tool has an accessible name, and reports when it is on.
- Menus and dialogs close with `Escape` and give the focus back.
- Theme colours are chosen to meet AA contrast in light and dark, and a custom text colour that
  is hard to read is pointed out.
- A high contrast (7:1) follows the reader's system setting, or
  [your choice](../customise/theming.md#high-contrast).
- In a menu, tools say whether they are on, and choices which one is chosen.
- The lists behind `/`, `@` and `:` tell the screen reader which row is meant while the focus stays in
  the text; `Enter` or `Tab` takes it.
- A picture gets no description from its file name. The author writes one, or ticks **Decoration
  only**: stored as `data-decorative="true"` with an empty `alt`.
- The accessibility check tool looks at pictures, headings, links, tables and colours.

Automated checks (axe, in light and dark) run in the browser tests. They do not replace testing
with a screen reader, which has not been done yet. Please
[report](https://github.com/almamun2b/lipikit/issues) what does not work for you.

Give each editor a `label`, so a screen reader can tell them apart.
