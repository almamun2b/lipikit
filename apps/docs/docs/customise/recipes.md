---
slug: /recipes
title: Recipes
description: 'Copy-and-paste recipes for the Lipikit editor: a custom button, a toggle, a dropdown, a form, a dialog, a status item and your own upload.'
keywords: [custom toolbar button, editor recipes, custom dialog]
---

Each recipe is one file of
[`examples/custom-tools`](https://github.com/almamun2b/lipikit/tree/main/examples/custom-tools), a small app
you can run, and you can try them in the [demos](/demos). Copy one and use it as `<ButtonExample />`; what you
pass to it, such as `value` and `onChange`, goes to the editor.

## A button

With an icon and a shortcut. Put a text in as a text node, never as HTML you glue together.

```tsx title="01-button.tsx" file=custom-tools/src/recipes/01-button.tsx

```

## Something that is on or off

`isActive` presses the button in, `isDisabled` greys it out, and `disabledReason` says why.

```tsx title="02-toggle-mark.tsx" file=custom-tools/src/recipes/02-toggle-mark.tsx

```

## A list

`listOnly` makes the whole button open the list. `toolOptions` adds a row of yours under a button that exists.

```tsx title="03-dropdown.tsx" file=custom-tools/src/recipes/03-dropdown.tsx

```

## A window with fields

The editor draws it, so this works in Vue and plain HTML too. `validate` returns what is wrong, or `null`.

```tsx title="04-form.tsx" file=custom-tools/src/recipes/04-form.tsx

```

## A window, a panel and a control of your own

When fields are not enough, draw it with React. `dialogs`, `panels` and `controls` are found by the name the tool gives.

```tsx title="05-dialog-and-panel.tsx" file=custom-tools/src/recipes/05-dialog-and-panel.tsx

```

## Something in the line under the text

`mount` gets a DOM element and returns how to stop.

```tsx title="07-status-item.tsx" file=custom-tools/src/recipes/07-status-item.tsx

```

## Replace a built-in tool

A tool with the id of a built-in one takes its place. `shortcuts` and `messages` change the rest.

```tsx title="08-override.tsx" file=custom-tools/src/recipes/08-override.tsx

```

## Uploads, a media library and mentions

`adapters` are the doors to your server. A tool whose door is missing is not shown.

```tsx title="09-adapters.tsx" file=custom-tools/src/recipes/09-adapters.tsx

```

For a new kind of block with all that belongs to it, see [Build your own feature](./build-a-feature.md).
