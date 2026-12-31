---
slug: /long-documents
title: Long documents
description: 'Table of contents, footnotes, anchors, collapsible sections and templates in the Lipikit document editor.'
keywords: [table of contents, footnotes, document editor]
---

Tools for text that people find their way around: a table of contents, footnotes, anchors,
collapsible sections and ready-made templates. In the `full` and `document` presets they are in the
`+` menu and the `/` menu; in the `document` preset also under **Insert** in the menubar. To put
them on a toolbar of your own, name them:

```tsx
<LipikitEditor toolbar="bold italic | details toc footnote anchor" />
```

## Table of contents

**Table of contents** adds a list of the headings where the cursor is. It changes as the headings
do. While a document has one, its headings get an `id` made from their words (`## Ink & paper`
becomes `ink-paper`), so the links work on your published page without any script.

```html
<nav class="toc" aria-label="Contents">
  <ol>
    <li data-level="2"><a href="#ink-paper">Ink &amp; paper</a></li>
  </ol>
</nav>
```

## Footnotes

**Footnote** asks for the words of the note, and leaves a numbered mark at the cursor. The notes
are listed at the end, in the order of their marks, each with a link back. Double-click a mark to
change its note. Delete the mark and its note goes too.

## Anchors

**Anchor** names a place, so a link can lead there: give the link the address `#the-name`. A name
starts with a letter and has no spaces.

## Collapsible sections

**Collapsible section** puts the chosen blocks into a `<details>` element with a heading to type
over. Readers open and close it in the browser, without script. Whether it starts open is saved
with the text.

## Templates

Give your own ready-made texts to the `templates` plugin. The tool appears in the `+` menu once
there is something to offer.

```tsx
import { LipikitEditor, templates } from '@lipikit/react';

const plugins = [
  templates([
    { id: 'meeting', label: 'Meeting notes', html: '<h2>Meeting</h2><ul><li><p></p></li></ul>' },
  ]),
];

<LipikitEditor plugins={plugins} />;
```

The HTML of a template follows the same [content rules](../customise/content-rules.md) as everything else in
the editor.

## Pasting from Word and Google Docs

Text copied from either arrives as headings, real lists with their levels and numbering,
checklists, tables and footnotes. Their fonts, sizes, colours and line heights are left behind, so
the text takes your site's look. Pictures that Word points to on the author's own disk can't be
read from a browser and are left out: copy such a picture on its own, or upload it.

## Turning them off

Leave a plugin out by its name: `exclude={['outline']}` removes the table of contents, footnotes
and anchors, and `exclude={['details']}` removes collapsible sections.

## Showing the result

The [server sanitizer](./saving-and-showing.md) keeps all of these, and the stylesheet from
`@lipikit/themes` styles them on your page.
