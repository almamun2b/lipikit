---
slug: /languages
title: Languages
description: 'Use the Lipikit editor in English or Bengali, change any label, add a language and write right to left.'
keywords: [Bengali text editor, localisation, RTL editor]
---

English (`en`) and Bengali (`bn`) are built in; [see it in Bengali](/demos/language/bengali).

```tsx
<LipikitEditor locale="bn" />
```

## Change words

```tsx
<LipikitEditor messages={{ en: { 'editor.label': 'Story', 'tool.bold': 'Strong' } }} />
```

## Add a language

Give messages for a new locale. What is missing falls back to the language (`fr-CA` → `fr`), then
to English.

```tsx
<LipikitEditor locale="fr" messages={{ fr: { 'tool.bold': 'Gras', 'tool.italic': 'Italique' } }} />
```

The keys are those of
[`en.ts`](https://github.com/almamun2b/lipikit/blob/main/packages/core/src/i18n/en.ts). `{name}`
in a message is filled in by the editor.

## Right to left

Set `dir="rtl"` on the editor for right-to-left text, or use the `ltr` and `rtl` tools on single paragraphs.
The toolbar and menus follow the direction of the page, such as `<html dir="rtl">`:
[demo](/demos/language/right-to-left).
