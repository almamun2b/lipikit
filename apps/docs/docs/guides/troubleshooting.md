---
slug: /troubleshooting
title: Troubleshooting
description: 'Answers to common problems with the Lipikit editor: missing styles, blocks lost after saving, a jumping cursor, uploads and duplicate TipTap versions.'
keywords: [rich text editor problems, editor not working]
---

### The editor has no styles

Import `lipikit/styles.css` once. With `unstyled`, import `lipikit/behaviour.css`: the editor needs its few rules to
work.

### My block or class is gone after saving

Your server removed it. Allow it with the sanitizer's `extend` option: see
[Build your own feature](../customise/build-a-feature.md#5-the-server). If it goes missing as soon as it is pasted
or opened, the editor doesn't know it: it needs an extension.

### The editor starts again, or loses the focus, when I type

Something that sets the editor up changes with every render. `plugins`, `adapters`, `content` and `extensions`
belong outside the component, or in `useMemo`:

```tsx
const plugins = [stamp]; // outside: the same array every time

export const Write = () => <LipikitEditor plugins={plugins} />;
```

A plugin that is made with options from your state says in its `key` when a new editor is needed: see
[Options of a plugin](../customise/plugins.md#options-of-a-plugin).

### The cursor jumps to the start

`value` is not the last text from `onChange`. Keep exactly what `onChange` gave, without trimming or cleaning it on
the way. If you don't need to change the text from outside, use `defaultValue`.

### A tool is not in the toolbar

- Is its name right? The console says `there is no tool "…"`.
- It may be in the `+` menu, because the bar is too narrow.
- Some tools need an [adapter](../customise/configuration.md) or a plugin package.

### “Adding different instances of a keyed plugin”

There are two versions of TipTap or ProseMirror on the page. Import `Node`, `Mark` and `Extension` from
`lipikit/core`, not from a TipTap of your own. For other TipTap extensions, see `npm ls @tiptap/core`: there must
be one version.

### Pictures are shown but not saved

Without `adapters.media.upload` a file exists only in the browser. The block says **Not uploaded yet**. With
`uploadOn: 'save'`, call `uploadPending()` before you save.

### Next.js says “window is not defined”

The editor itself is safe on a server. A plugin of yours that touches `window` when it is imported is not: move
that into its `extensions` or `run`.

### Colours and alignment are missing on the published page

Import `lipikit/content.css` and put the text in an element with the class `lipikit-content`. If only inline
values are missing, your [Content Security Policy](./security.md#content-security-policy) blocks them.

### Something else

Look for it in the [known questions](./faq.md) and the
[issues](https://github.com/almamun2b/lipikit/issues). In a new issue, the HTML of `getHTML()` and your `toolbar` and
`plugins` help the most.
