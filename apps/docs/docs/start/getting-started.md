---
slug: /getting-started
title: Getting started
description: 'Install the Lipikit rich text editor in a React app, show your first editor, save its HTML and choose a preset.'
keywords: [install Lipikit, React rich text editor, getting started]
---

## Install

```bash
npm install lipikit
```

React 18.3 or 19 is needed. All packages are ES modules.

## Show the editor

```tsx
import { LipikitEditor } from 'lipikit';
import 'lipikit/styles.css';

export function Write() {
  return (
    <LipikitEditor
      label="Post body"
      preset="blog"
      defaultValue="<p>Hello</p>"
      onChange={(html) => console.log(html)}
    />
  );
}
```

`onChange` receives the HTML to store; it is `""` when nothing is written.

## Choose what it offers

A preset is a ready-made toolbar. All presets read and write the same documents.

| Preset           | For                         |
| ---------------- | --------------------------- |
| `minimal`        | comments and short messages |
| `basic`          | a description field         |
| `blog`           | articles                    |
| `document`       | word processing             |
| `full` (default) | every tool                  |

## Next

- [Build your own toolbar](../customise/toolbar.md)
- [Match your brand](../customise/theming.md)
- [Add a button of your own](../customise/recipes.md)
- [Coming from TinyMCE?](./from-tinymce.md)
- [Clean the HTML on your server](../guides/saving-and-showing.md) — always do this before you show text
  that came from a browser.
