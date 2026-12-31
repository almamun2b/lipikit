---
slug: /content-rules
title: Content rules
description: 'Decide what a document may hold: colours, fonts, sizes, links, embeds and limits, shared by the editor and the server.'
keywords: [content rules, allowed HTML, embeds]
---

`content` says what a document may hold. The editor offers only that, and the
[server sanitizer](../guides/saving-and-showing.md) removes everything else — so give both the same
object.

```ts title="content.ts"
import { themeSwatches, type ContentConfig, type DeepPartial } from 'lipikit/core';

export const content: DeepPartial<ContentConfig> = {
  headingLevels: [2, 3],
  fonts: [
    { name: 'Inter', stack: 'Inter, sans-serif' },
    { name: 'Hind Siliguri', stack: "'Hind Siliguri', sans-serif" },
  ],
  deviceFonts: false,
  fontSize: { min: 12, max: 48, presets: [12, 14, 16, 18, 24, 32, 48] },
  textColors: [...themeSwatches('ink'), { name: 'Brand', value: '#e11d48' }],
  customColors: false,
  media: { maxSize: { image: 2_000_000 } },
};
```

```tsx
<LipikitEditor content={content} />
```

Objects are merged with the defaults key by key; lists replace the default whole.

| Key                                | Default                                                                      |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| `headingLevels`                    | `[1, 2, 3, 4]`                                                               |
| `fonts`, `deviceFonts`             | common fonts; fonts on the author's device allowed                           |
| `fontFallbacks`                    | what follows a device font: `sans`, `serif`, `mono`                          |
| `fontSize`                         | 8–96 px                                                                      |
| `textColors`, `highlightColors`    | eight theme colours each                                                     |
| `customColors`                     | `true`                                                                       |
| `lineHeights`                      | `1` … `2.5`                                                                  |
| `maxIndent`                        | 6                                                                            |
| `bulletStyles`, `numberStyles`     | including Greek, Roman and Bengali numbers                                   |
| `codeLanguages`                    | JavaScript, TypeScript, JSON, Shell, HTML, CSS, SQL and more                 |
| `embeds`                           | YouTube, Vimeo                                                               |
| `link.protocols`                   | `http`, `https`, `mailto`, `tel`                                             |
| `media.fileTypes`, `media.maxSize` | common image, video and audio types (yours replace the list); 10, 100, 25 MB |
| `media.protocols`                  | `https`; addresses of your own site always work                              |
| `limits.documentBytes`             | 2,000,000                                                                    |
| `wordsPerMinute`                   | 220                                                                          |

Theme colours are stored by name (`var(--lipikit-ink-red)`), so published text follows the
reader's theme. A custom colour is stored as `#rrggbb`, and the editor warns when it is hard to
read on a light or dark page.

## More players

YouTube and Vimeo are on by default. Add the others you want, on the page **and** on the server,
since the sanitizer reads the same list:

```ts
import { codepen, dailymotion, loom, soundcloud, spotify, vimeo, youtube } from 'lipikit/core';

export const content = { embeds: [youtube, vimeo, loom, spotify] };
```

A `Content-Security-Policy` needs their hosts under `frame-src`.

## A player of your own

An embed provider turns a page address into a player address. Its hosts are the only places a
player may be loaded from.

```ts
import type { EmbedProvider } from 'lipikit/core';
import { vimeo, youtube } from 'lipikit/core';

const peertube: EmbedProvider = {
  name: 'PeerTube',
  hosts: ['video.example.org'],
  parse: (url) => {
    if (url.hostname !== 'video.example.org') return undefined; // not ours
    const id = /^\/w\/([\w-]+)$/.exec(url.pathname)?.[1];
    return id ? `https://video.example.org/videos/embed/${id}` : null; // ours, but no video
  },
};

export const content = { embeds: [youtube, vimeo, peertube] };
```
