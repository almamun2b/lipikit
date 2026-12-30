---
slug: /introduction
title: Introduction
description: 'Lipikit is a free, open-source rich text editor for React and any website: a fully customisable WYSIWYG editor built on TipTap and ProseMirror.'
keywords: [Lipikit, rich text editor, WYSIWYG editor, TipTap]
---

Lipikit (লিপিকিট, from _lipi_, "script") is a rich text editor you can shape completely. It is built on
[TipTap](https://tiptap.dev) and ProseMirror, and works in React or, as a custom element, on any
website.

:::caution In development
Lipikit is not published to npm yet. The install commands on this site work from the first
release. [FEATURES.md](https://github.com/almamun2b/lipikit/blob/main/FEATURES.md) says what works
today and what is planned.
:::

## What you get

A text editor for a comment box, a blog, or a whole document, from one package:

- formatting, colours, fonts, lists, tables, links, images, video and audio;
- a toolbar, menubar, right-click menu and `/` menu that you decide;
- tables of contents, footnotes, autosave, mentions and a character limit;
- your own tools, themes, languages and content rules;
- a server sanitizer that follows the same rules as the editor.

[All features](./features.md) lists them one by one.

## Packages

| Package                         | Use it for                                          |
| ------------------------------- | --------------------------------------------------- |
| `lipikit`                       | everything, through one install                     |
| `@lipikit/react`                | the React component                                 |
| `@lipikit/element`              | `<lipikit-editor>` for plain HTML and other stacks  |
| `@lipikit/server`               | cleaning and preparing HTML on your server          |
| `@lipikit/themes`               | the stylesheets and design tokens                   |
| `@lipikit/core`                 | the headless core: schema, tools, commands, plugins |
| `@lipikit/plugin-markdown`      | Markdown in and out                                 |
| `@lipikit/plugin-math`          | formulas with KaTeX                                 |
| `@lipikit/plugin-pages`         | page view, printing and PDF                         |
| `@lipikit/plugin-docx`          | Word files in and out                               |
| `@lipikit/plugin-comments`      | comments and review                                 |
| `@lipikit/plugin-track-changes` | suggestions to accept or reject                     |
| `@lipikit/plugin-collaboration` | writing together with Yjs                           |
| `@lipikit/plugin-ai`            | AI writing assistant                                |
