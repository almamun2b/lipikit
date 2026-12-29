---
title: Languages
---

English (`en`) and Bengali (`bn`) are built in.

```tsx
<KolomEditor locale="bn" />
```

## Change words

```tsx
<KolomEditor messages={{ en: { 'editor.label': 'Story', 'tool.bold': 'Strong' } }} />
```

## Add a language

Give messages for a new locale. What is missing falls back to the language (`fr-CA` → `fr`), then
to English.

```tsx
<KolomEditor locale="fr" messages={{ fr: { 'tool.bold': 'Gras', 'tool.italic': 'Italique' } }} />
```

The keys are those of
[`en.ts`](https://github.com/almamun2b/kolom/blob/main/packages/core/src/i18n/en.ts). `{name}`
in a message is filled in by the editor.

## Right to left

Set `dir="rtl"` for right-to-left text, or use the `ltr` and `rtl` tools on single paragraphs.
