---
slug: /writing-tools
title: Writing tools
description: 'Status line, character limit, autosave and drafts, mentions, emoji, date and hidden characters in the Lipikit editor.'
keywords: [autosave, character limit, mentions]
---

## The status line

The line under the text is named like the toolbar: items separated by spaces, and `|` pushes
what follows to the right. `false` hides it.

```tsx
<LipikitEditor statusBar="path | words characters readingTime autosave" />
```

| Item          | Shows                                                                                     |
| ------------- | ----------------------------------------------------------------------------------------- |
| `path`        | the blocks around the cursor; pressing one selects it                                     |
| `words`       | the number of words                                                                       |
| `characters`  | the number of characters, against the limit when there is one                             |
| `readingTime` | whole minutes, at `content.wordsPerMinute`                                                |
| `autosave`    | `Saving…`, `Saved` or `Not saved`, when [autosave](#autosave) is set up                   |
| `people`      | who is here and the connection, with [collaboration](../plugin-packages/collaboration.md) |

Your own items go in `statusItems`, under the name you use:

```tsx
<LipikitEditor statusBar="words | version" statusItems={{ version: () => 'Draft 3' }} />
```

## Character limit

```tsx
<LipikitEditor content={{ limits: { characters: 280 } }} />
```

The editor takes no more than that, and the status line shows how near the author is. A limit
in the browser is a convenience: check the length again on your server, for example with
`htmlToText(html).length` from `@lipikit/server`.

## Autosave

```tsx
const editor = useRef<LipikitHandle>(null);

<LipikitEditor
  ref={editor}
  autosave={{
    key: 'post-42',
    // Leave `save` out to keep the draft in the browser only.
    save: (html) => fetch('/api/posts/42/draft', { method: 'PUT', body: html }).then(check),
  }}
/>;
```

A moment after the author pauses (`delay`, one second by default), the text is written to the
browser under `key`, and sent to `save` if you give one. Once `save` succeeds the browser copy
is let go. If it fails, the copy stays, the status line says **Not saved** with a button to try again, and the text is sent again
after a pause that grows from two seconds to a minute, and as soon as the connection is back. A full
or blocked browser storage also shows **Not saved**. Without `save`, call `editor.current.clearDraft()` when
your form has been stored.

When the page is opened again with a draft that differs from the text, a line above the editor
offers **Restore** and **Discard**. Until the author chooses, saving goes on and the new draft is kept
beside the old one, so neither is lost.

Drafts live in `localStorage`, or in the `storage` adapter you give. Use one key per document
and per user, and don't use drafts for text that must not stay on the device.

## Before the page is left

```tsx
<LipikitEditor ref={editor} warnOnLeave />
```

The browser asks before the page is closed or left while a change is not saved. A change counts as
saved after `autosave.save` succeeds, when the browser sends the form around the editor, and when you
say so:

```tsx
await store(editor.current.getHTML());
editor.current.markSaved(); // also lets go of the autosave draft
```

It is off by default. Browsers write the question themselves, and a router that changes the page
without loading a new one doesn't ask: use its own guard for that.

## Focus mode

The `focus` tool (in the `+` menu) shows nothing but the text, over the whole page. Shortcuts, `/` and
the menu over selected words still work. `Escape`, or the button in the corner, leaves it.

## Links

With the cursor in a link, a card under it shows the address and lets the author open, copy, change or
remove it. `Ctrl` + click (`⌘` + click on a Mac) opens a link right away.

## Mentions

Give a source of people and `@` lists them:

```tsx
<LipikitEditor
  adapters={{
    mentions: {
      search: async (query, { signal }) =>
        fetch(`/api/people?q=${encodeURIComponent(query)}`, { signal }).then((r) => r.json()),
      // each: { id, label, detail? }
    },
  }}
/>
```

Several sources can have their own characters, such as `[{ char: '@', … }, { char: '#', … }]`.
A mention is stored as
`<span class="mention" data-type="mention" data-id="…" data-label="…" data-char="@">@Name</span>`,
which the sanitizer keeps. Treat `data-id` as something the browser sent: check it on your
server before you notify anyone.

## Emoji by name

Typing `:` and two letters of a name lists the matching emoji: `:rocket` → 🚀. Leave it out
with `exclude={['emojiSuggest']}`.

## Date and time

The `date` tool writes today's date or the time in the editor's language. Give your own
choices as `Intl.DateTimeFormat` options:

```tsx
import { dateTime } from '@lipikit/react';

<LipikitEditor plugins={[dateTime({ formats: [{ dateStyle: 'long' }, { year: 'numeric' }] })]} />;
```

## Hidden characters

The `invisible` tool shows spaces, line breaks and paragraph ends. Nothing is added to the text.

## Keyboard shortcuts

`Ctrl` + `/` (`⌘` + `/` on a Mac), or the `help` tool, lists every key, with your
[own shortcuts](../customise/toolbar.md#keyboard-shortcuts).
