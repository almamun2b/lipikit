---
'@lipikit/core': minor
'@lipikit/react': minor
---

Formatting works on what is selected, all of it.

- In a selection of table cells, alignment, line spacing, indents, reading direction, lists, clear
  formatting, change case and copy formatting now reach every selected cell, and no other.
- "Move up" and "Move down" take all the selected blocks along, and are off at the edges.
- Changing the words of a link no longer removes a mention in them.
- The element path and the kinds of emoji and characters have a name in every language. A plugin
  names its own nodes with the message `node.<type>`.
- `value={null}` means no text. The preview gets the text as it is stored.
- A form is no longer stuck when storing its files breaks off.
- `selectedRanges` is new, for commands of your own.
- `SymbolGroup.name` is now a message key, such as `symbols.arrows`.
