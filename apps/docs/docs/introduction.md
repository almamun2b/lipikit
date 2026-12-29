---
title: Introduction
---

Kolom (কলম, "pen") is a rich text editor you can shape completely. It is built on
[TipTap](https://tiptap.dev) and ProseMirror, and works in React or, as a custom element, on any
website.

:::caution In development
Kolom is not published to npm yet. The install commands on this site work from the first
release. [FEATURES.md](https://github.com/almamun2b/kolom/blob/main/FEATURES.md) says what works
today and what is planned.
:::

## What you get

- Text formatting, colours, fonts and sizes, change case, format painter.
- Headings, lists with numbering styles, checklists, alignment, line height, text direction.
- Tables, links, images, video, audio, YouTube and Vimeo.
- A toolbar that never wraps: what does not fit moves into a `+` menu.
- Menus over selected text, tables, code and media, and a `/` menu to add blocks.
- Find and replace, source view, preview, accessibility check, special characters and emoji.
- English and Bengali, light and dark.
- A server sanitizer that follows the same rules as the editor.

## Packages

| Package                 | Use it for                                          |
| ----------------------- | --------------------------------------------------- |
| `kolom`                 | everything, through one install                     |
| `@kolom-editor/react`   | the React component                                 |
| `@kolom-editor/element` | `<kolom-editor>` for plain HTML and other stacks    |
| `@kolom-editor/server`  | cleaning and preparing HTML on your server          |
| `@kolom-editor/themes`  | the stylesheets and design tokens                   |
| `@kolom-editor/core`    | the headless core: schema, tools, commands, plugins |

## Planned

A menubar, autosave, Markdown and Word paste, Word (`.docx`) import and export, page view and
print, comments, real-time collaboration, an AI assistant and track changes. None of these exist
yet.
