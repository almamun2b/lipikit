---
slug: /toolbar
title: Toolbar, menus and shortcuts
description: 'Build your own toolbar, menubar, right-click menu and keyboard shortcuts for the Lipikit editor.'
keywords: [editor toolbar, menubar, keyboard shortcuts]
---

To see each of these working, with code to copy: the [toolbar demos](/demos/toolbar/your-toolbar).

## Write your own

A toolbar is a string: tool names separated by spaces, groups by `|`.

```tsx
<LipikitEditor toolbar="undo redo | block | bold italic underline | link image" />
```

Several rows are an array. `false` removes the toolbar.

```tsx
<LipikitEditor toolbar={['undo redo | bold italic', 'align | table']} />
<LipikitEditor toolbar={false} />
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
| Insert    | `details` `toc` `footnote` `anchor`                                                                                |
| Document  | `find` `source` `preview` `check` `spellcheck` `invisible` `help` `fullscreen` `focus`                             |
| Table     | See [Tables](#tables)                                                                                              |

`image`, `video` and `audio` add files of the device or a web address; see
[Images, video and audio](../guides/media.md). `preview` appears only with a `preview` adapter.

## Options of your own

Any tool can hold options of yours in its ▾ list, by the name of the tool. None are there by
default.

```tsx
<LipikitEditor
  toolOptions={{
    image: [
      {
        id: 'library',
        label: 'From our media',
        icon: 'library',
        run: ({ ui }) => ui.openDialog('mediaLibrary'),
      },
    ],
    link: [
      { id: 'page', label: 'Link to a page', at: 'start', run: ({ editor }) => linkToPage(editor) },
    ],
  }}
/>
```

| Key                 |                                                                            |
| ------------------- | -------------------------------------------------------------------------- |
| `id`                | its name within that tool                                                  |
| `label`             | the text, or a [message key](./languages.md)                               |
| `icon`              | an icon of the editor, or one from your [`icons`](./theming.md)            |
| `at`                | `'start'` or `'end'` (default) of the list                                 |
| `slash`, `keywords` | `slash: true` also lists it in the `/` menu; `keywords` help to find it    |
| `isDisabled`        | gets the same context as `run`                                             |
| `run`               | gets `{ editor, ui, t, … }`; `ui.openDialog(name)` opens a window of yours |

A tool that opens a panel, such as `color`, shows your options under the panel. For a button of its
own in the bar, write [a tool](./plugins.md#a-button-with-a-window).

## Menubar

A row of named menus, as in a word processor. It is on in the `document` preset.

```tsx
<LipikitEditor menubar />
<LipikitEditor menubar={false} preset="document" />
<LipikitEditor menubar={[{ id: 'mine', label: 'Mine', items: 'bold italic | link' }]} />
```

`items` are tool names, `|` draws a line, and `label` is a [message key](./languages.md) or the
text itself. The arrow keys walk the menus. Fields of the bar (block type, font, size) have no
menu row. The `<lipikit-editor>` element takes a `menubar` attribute.

## Right-click menu

In the `full` (default) and `document` presets, a right-click in a table or on a link opens the
editor's own menu; so do the menu key and `Shift+F10`. Everywhere else, with `Shift` held, and on
a touch screen, the browser's menu is shown, so spelling suggestions stay.

```tsx
<LipikitEditor contextMenu={false} />
<LipikitEditor
  contextMenu={[
    { in: 'selection', items: 'bold italic | link' },
    { in: 'table', items: 'tableRowAfter tableColumnAfter | tableDelete' },
  ]}
/>
```

`in` is a node or mark name, `selection` for selected text, or `*` for anywhere. Tools that
can't be used at that place are left out. The element's attribute is `contextmenu-tools`.

## Tables

The menu over a table (and the Table menu of the menubar) holds these tools:

| Names                                                                   | What they do                             |
| ----------------------------------------------------------------------- | ---------------------------------------- |
| `tableRowBefore` `tableRowAfter` `tableColumnBefore` `tableColumnAfter` | add rows and columns                     |
| `tableMerge` `tableSplit`                                               | merge and split cells                    |
| `tableHeaderRow` `tableHeaderColumn`                                    | header cells                             |
| `tableCellColor` `tableCellAlign`                                       | a highlight colour, top/middle/bottom    |
| `tableColumnWidth` `tableStyle`                                         | column width; striped, plain, no borders |
| `tableRowDelete` `tableColumnDelete` `tableDelete`                      | delete                                   |

With a mouse, drag the edge of a column to size it. `content={{ tableColumnResize: false }}`
turns widths off.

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
| `Mod+/`                                                 | the list of all shortcuts               |
| `Alt+F10`, then `Escape`                                | to the toolbar, and back to the text    |
| `/` on a new line                                       | the block menu                          |

Change them by tool name; `false` removes one:

```tsx
<LipikitEditor shortcuts={{ link: 'Mod+Shift+K', strike: false }} />
```
