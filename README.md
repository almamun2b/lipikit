# Lipikit (লিপিকিট) – rich text editor for React and any website

Lipikit is a free, open-source **rich text editor** (WYSIWYG editor) built on
[TipTap](https://tiptap.dev) and ProseMirror. Use it as a React component, or as a web component
in Vue, Angular, Svelte, PHP and plain HTML. Every part of it can be changed.

[![CI](https://github.com/almamun2b/lipikit/actions/workflows/ci.yml/badge.svg)](https://github.com/almamun2b/lipikit/actions/workflows/ci.yml)
[![E2E](https://github.com/almamun2b/lipikit/actions/workflows/e2e.yml/badge.svg)](https://github.com/almamun2b/lipikit/actions/workflows/e2e.yml)
[![MIT licence](https://img.shields.io/badge/licence-MIT-6d28d9)](LICENSE)

**[Documentation](https://almamun2b.github.io/lipikit/)** ·
**[Demos](https://almamun2b.github.io/lipikit/demos)** ·
**[Playground](https://almamun2b.github.io/lipikit/playground)** ·
**[Features](https://almamun2b.github.io/lipikit/docs/features)** ·
**[API](https://almamun2b.github.io/lipikit/docs/api)**

> **Status: in development.** Nothing is published to npm yet; the commands below work from the
> first release. [FEATURES.md](FEATURES.md) says what works today and what is planned.

## Quick start

```bash
npm install lipikit
```

```tsx
import { LipikitEditor } from 'lipikit';
import 'lipikit/styles.css';

<LipikitEditor preset="blog" defaultValue="<p>Hello</p>" onChange={(html) => save(html)} />;
```

## Why Lipikit

- **A complete editor:** formatting, tables, images, video, footnotes, table of contents, find and
  replace, autosave, mentions and more.
- **Everything is replaceable:** toolbar, menus, tools, icons, text, colours, layout and content
  rules.
- **Plugins all the way down:** built-in features use the same API as yours.
- **Safe to publish:** one set of rules for the editor and the server sanitizer.
- **Accessible:** keyboard and screen reader support, checked contrast, an accessibility checker.
- **English and বাংলা**, light and dark, left to right and right to left.
- **Bring your own services:** uploads and other back ends are small adapters; no keys ever live
  in the packages.

## Packages

| Package                                                          | Use it for                                |
| ---------------------------------------------------------------- | ----------------------------------------- |
| [`lipikit`](packages/lipikit)                                    | everything, through one install           |
| [`@lipikit/react`](packages/react)                               | the React component                       |
| [`@lipikit/element`](packages/element)                           | the `<lipikit-editor>` web component      |
| [`@lipikit/server`](packages/server)                             | cleaning and preparing HTML on a server   |
| [`@lipikit/themes`](packages/themes)                             | stylesheets and design tokens             |
| [`@lipikit/core`](packages/core)                                 | the headless core: tools, commands, rules |
| [`@lipikit/plugin-markdown`](packages/plugin-markdown)           | Markdown in and out                       |
| [`@lipikit/plugin-math`](packages/plugin-math)                   | formulas with KaTeX                       |
| [`@lipikit/plugin-pages`](packages/plugin-pages)                 | page view, printing and PDF               |
| [`@lipikit/plugin-docx`](packages/plugin-docx)                   | Word files in and out                     |
| [`@lipikit/plugin-comments`](packages/plugin-comments)           | comments and review                       |
| [`@lipikit/plugin-track-changes`](packages/plugin-track-changes) | suggestions to accept or reject           |
| [`@lipikit/plugin-collaboration`](packages/plugin-collaboration) | writing together with Yjs                 |
| [`@lipikit/plugin-ai`](packages/plugin-ai)                       | AI writing assistant                      |

## Project documents

|                                                        |                                          |
| ------------------------------------------------------ | ---------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md)                     | how it is built                          |
| [DESIGN.md](DESIGN.md)                                 | design system and theming                |
| [FEATURES.md](FEATURES.md)                             | feature status                           |
| [CONTRIBUTING.md](CONTRIBUTING.md)                     | rules for a change                       |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)             | working on the code                      |
| [docs/RELEASE.md](docs/RELEASE.md)                     | releases (in Bengali)                    |
| [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md) | known limitations and ideas (in Bengali) |

The [demos](https://almamun2b.github.io/lipikit/demos) are working editors with code to copy. Small apps for
Vite + React, Next.js, Vue and plain HTML are in [`examples/`](examples).

## License

[MIT](LICENSE)
