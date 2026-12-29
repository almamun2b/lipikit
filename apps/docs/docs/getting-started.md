---
title: Getting started
---

## Install

```bash
npm install kolom
```

React 18.3 or 19 is needed. All packages are ES modules.

## Show the editor

```tsx
import { KolomEditor } from 'kolom';
import 'kolom/styles.css';

export function Write() {
  return (
    <KolomEditor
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

- [Build your own toolbar](./toolbar.md)
- [Match your brand](./theming.md)
- [Clean the HTML on your server](./saving-and-showing.md) — always do this before you show text
  that came from a browser.
