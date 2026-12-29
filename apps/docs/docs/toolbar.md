---
title: Toolbar and shortcuts
---

## Write your own

A toolbar is a string: tool names separated by spaces, groups by `|`.

```tsx
<KolomEditor toolbar="undo redo | block | bold italic underline | link image" />
```

Several rows are an array. `false` removes the toolbar.

```tsx
<KolomEditor toolbar={['undo redo | bold italic', 'align | table']} />
<KolomEditor toolbar={false} />
```

What does not fit the width moves into the `+` menu. `moreMenu` names tools that are always
there; `moreMenu={false}` removes the menu.

## Tool names

| Group     | Names                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------ |
| History   | `undo` `redo`                                                                                                      |
| Type      | `block` `fontFamily` `fontSize`                                                                                    |
| Text      | `bold` `italic` `underline` `strike` `code` `subscript` `superscript` `color` `highlight` `case` `clear` `painter` |
| Paragraph | `align` `lineHeight` `outdent` `indent` `up` `down` `ltr` `rtl`                                                    |
| Blocks    | `bulletList` `orderedList` `taskList` `quote` `codeBlock` `callout` `divider` `table`                              |
| Insert    | `link` `image` `video` `audio` `characters` `emoji` `date`                                                         |
| Document  | `find` `source` `preview` `check` `spellcheck` `invisible` `help` `fullscreen`                                     |

`image`, `video` and `audio` offer uploads and your library only when you give those
[adapters](./media.md), and `preview` appears only with a `preview` adapter.

## Keyboard shortcuts

`Mod` is `Ctrl`, or `⌘` on a Mac.

| Keys                                                    | Tool                                    |
| ------------------------------------------------------- | --------------------------------------- |
| `Mod+B` `Mod+I` `Mod+U`                                 | bold, italic, underline                 |
| `Mod+Shift+S`                                           | strikethrough                           |
| `Mod+Shift+H`                                           | highlight                               |
| `Mod+E`                                                 | inline code                             |
| `Mod+,` `Mod+.`                                         | subscript, superscript                  |
| `Mod+K`                                                 | link                                    |
| `Mod+Shift+L` `Mod+Shift+E` `Mod+Shift+R` `Mod+Shift+J` | align left, centre, right, justify      |
| `Mod+Shift+7` `Mod+Shift+8` `Mod+Shift+9`               | numbered list, bulleted list, checklist |
| `Mod+[` `Mod+]`                                         | indent less, more                       |
| `Mod+\`                                                 | clear formatting                        |
| `Mod+F`                                                 | find and replace                        |
| `Mod+Shift+F`                                           | full screen                             |
| `Mod+Z` `Mod+Shift+Z`                                   | undo, redo                              |
| `/` on a new line                                       | the block menu                          |

Change them by tool name; `false` removes one:

```tsx
<KolomEditor shortcuts={{ link: 'Mod+Shift+K', strike: false }} />
```
