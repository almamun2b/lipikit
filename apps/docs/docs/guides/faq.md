---
slug: /faq
title: Questions
description: 'Answers about the Lipikit rich text editor: browsers, licence, use without React, styling and server cleaning.'
keywords: [Lipikit FAQ, rich text editor questions]
---

### Which browsers work?

The browser tests run in Chromium, Firefox and WebKit, and on a phone-sized Chromium.

### Is it free?

Yes, MIT licensed. It uses only TipTap's MIT extensions.

### Can I use it without React?

Yes: [`<lipikit-editor>`](../frameworks/html.md). React is inside that bundle; your page does not
need it.

### My styles leak into the editor

Lipikit's styles are in cascade layers, so unlayered global rules of your site win. Put those rules
in a layer, or narrow them so they skip `.lipikit-root`.

### Something I allow is removed on the server

The editor and the sanitizer need the same `content` object, and markup from your own extensions
needs the sanitizer's `extend` option.

### Something doesn't work

See [Troubleshooting](./troubleshooting.md).

### Where do I report a bug or a security problem?

Bugs: [GitHub issues](https://github.com/almamun2b/lipikit/issues). Security problems: see
[SECURITY.md](https://github.com/almamun2b/lipikit/blob/main/SECURITY.md).
