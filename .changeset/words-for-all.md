---
'@lipikit/core': minor
'@lipikit/react': minor
'@lipikit/server': minor
'@lipikit/themes': patch
---

- A picture is no longer described by the name of its file. Authors write the description, or tick
  **Decoration only**, stored as `data-decorative="true"`; the accessibility check accepts that.
- The lists behind `/`, `@` and `:` tell screen readers which row is meant, and `Tab` takes it.
- Rows of a menu that are on or off are `menuitemcheckbox`, and choices `menuitemradio`, with
  `aria-checked` in place of `aria-current`.
- A colour that can't be read is explained in words.
- The menu of a picture no longer lies under its resize handles.
- When saving fails, the status line has a **Try again** button.
