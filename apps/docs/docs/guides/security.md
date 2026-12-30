---
slug: /security
title: Security
description: 'How to use the Lipikit rich text editor safely: sanitize on the server, set a Content Security Policy, check uploads and publish without private notes.'
keywords: [rich text editor security, Content Security Policy, XSS]
---

## Who checks what

| Where           | What it does                                            | Can you rely on it?                    |
| --------------- | ------------------------------------------------------- | -------------------------------------- |
| The editor      | drops scripts, handlers and bad addresses while writing | No: a request can be sent without it   |
| **Your server** | `createSanitizer` cleans the HTML before it is stored   | **Yes. This is the line that matters** |
| The browser     | a Content Security Policy stops what still came through | As a second line                       |

## Clean on the server

```ts
import { createSanitizer } from 'lipikit/server';

import { content } from './content';

const clean = createSanitizer({ content });
const stored = clean(request.body.html);
```

Give it the same [content rules](../customise/content-rules.md) as the editor. In `extend`, allow only the exact
tags, attributes and classes your plugin writes. An `on…` attribute, `style`, or a class rule such as `/.*/`
opens the door again.

If you store JSON, check it with `validateDocument` from `lipikit/core`, and clean the HTML you make from it.

## Content Security Policy

The editor needs no `unsafe-eval` and loads nothing from other servers. This is enough for it:

```text
script-src 'self';
style-src 'self';
style-src-attr 'unsafe-inline';
img-src 'self' blob: data: https:;
media-src 'self' blob: https:;
font-src 'self' data:;
connect-src 'self';
frame-src https://www.youtube-nocookie.com https://player.vimeo.com;
```

- `style-src-attr 'unsafe-inline'` is for **published pages** and the preview: alignment, colours and sizes are
  stored in `style`, and without it the reader doesn't see them. The sanitizer writes those values again by its
  own rules, so nothing else gets in. The editor itself also works without it.
- `blob:` shows a picture while it is being uploaded.
- `https:` for pictures can be narrowed to the servers you use.
- Printing with `@lipikit/plugin-pages` makes a page with a `<style>` of its own, which needs
  `style-src 'unsafe-inline'`.
- With the CDN file, add `https://cdn.jsdelivr.net` to `script-src` and `style-src`, and pin the version.

## Uploads

`accept` and the size limit in the editor are a help for the author, not a check. In your upload route:

- see who is asking, and limit how often;
- check the size and the type again, and refuse SVG and HTML unless you clean them;
- give the file a name of your own;
- send it back with `X-Content-Type-Options: nosniff`, best from another domain.

[`examples/next`](https://github.com/almamun2b/lipikit/tree/main/examples/next) has such a route.

## What should not be public

Suggestions hold the deleted words and the names of their authors, and comments leave marks. Use
[`publishable`](./saving-and-showing.md#before-it-is-public) for what readers get.

Drafts of `autosave` stay in the browser. Don't use it for text that must not be left on a shared computer.

## Keys

No package holds a key or calls a service. An AI model, a storage or a search is always reached through a
function of yours. Keep the key on your server, and let that function call your server.

## Report a problem

Please report it privately: see
[SECURITY.md](https://github.com/almamun2b/lipikit/blob/main/SECURITY.md).
