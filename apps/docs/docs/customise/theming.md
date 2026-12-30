---
slug: /theming
title: Theming
description: 'Theme the Lipikit editor with design tokens, dark mode, class names, your own icons and components.'
keywords: [editor theming, dark mode, design tokens]
---

## Light and dark

By default the editor follows a `.dark` class or `data-theme` attribute around it.

```tsx
<LipikitEditor theme={{ mode: 'dark' }} /> // 'light' | 'dark' | 'auto' | 'inherit'
```

`auto` follows the reader's system setting.

## High contrast

When the reader's system asks for more contrast, texts, borders and colours reach 7:1, in light and
in dark. Choose it yourself, or turn it off:

```tsx
<LipikitEditor theme={{ contrast: 'more' }} /> // 'auto' (default) | 'more' | 'no-preference'
```

On a published page, put `data-contrast="more"` on the element with `lipikit-content`. Tokens of
yours win over these colours.

## Edit in place

`inline` takes the frame away: the text looks as it does on the page, and the toolbar floats over it
while it has the focus.

```tsx
<LipikitEditor inline toolbar="bold italic | link" />
```

Leave some room above the first line, about 60 px, or the toolbar covers it at the top of the page.
The line under the text is shown only when you set `statusBar`.

## Corners

```tsx
<LipikitEditor theme={{ radius: 'none' }} /> // 'none' | 'sm' | 'md' | 'lg' (default)
<LipikitEditor theme={{ radius: '12px' }} /> // any CSS length
```

The toolbar and the line under the text follow. A class works too, such as `className="rounded-none"`
with Tailwind. For the buttons and panels, set the `radius-sm`, `radius-md` and `radius-lg` tokens.

## Tokens

Every colour, radius, space and font is a CSS custom property starting with `--lipikit-`. Set them
in your CSS:

```css
.lipikit-root,
.lipikit-content {
  --lipikit-color-accent: #e11d48;
  --lipikit-color-accent-text: #be123c;
  --lipikit-radius-lg: 4px;
  --lipikit-font-ui: 'Inter', sans-serif;
}
```

or on one editor, without the prefix:

```tsx
<LipikitEditor theme={{ tokens: { 'color-accent': '#e11d48' } }} />
```

The stylesheet lives in CSS cascade layers, so any CSS of yours wins without `!important`. The
other side of that: a global rule of your site, such as `button { … }`, also applies to the
editor's buttons. If that gets in the way, put your global or framework CSS in a layer of its own.

### Tokens for the whole editor

`color-surface`, `color-surface-raised`, `color-surface-sunken`, `color-text`,
`color-text-muted`, `color-border`, `color-border-strong`, `color-accent`, `color-accent-text`,
`color-accent-contrast`, `color-danger`, `color-danger-contrast`, `color-warning`, `color-success`, `color-selection`,
`color-focus`, `color-scrim` (behind windows), `radius-sm`/`md`/`lg`, `space-1` … `space-6`, `font-ui`, `font-content`,
`font-mono`, `text-xs`/`sm`/`md`, `shadow-popover`, `z-toolbar`/`popover`/`dialog`/`toast`,
`duration-fast`.

### Tokens for one part

| Token                                    | Part                               |
| ---------------------------------------- | ---------------------------------- |
| `root-radius`, `root-border`             | the frame                          |
| `toolbar-bg`, `toolbar-padding`          | the toolbar                        |
| `toolbar-offset`                         | where the sticky toolbar stops     |
| `button-size`, `button-radius`           | toolbar buttons                    |
| `content-padding`, `content-size`        | the text while editing / published |
| `editor-min-height`, `editor-max-height` | the height of the text area        |
| `popover-bg`, `popover-radius`           | panels that open from the toolbar  |
| `status-bg`                              | the word count line                |

## Classes per part

Each part has a `data-part` attribute and a `lipikit-<part>` class. Add your own classes with
`classNames`:

```tsx
<LipikitEditor classNames={{ root: 'shadow-lg', content: 'prose' }} />
```

Parts: `root`, `toolbar`, `toolbar-group`, `button`, `split-button`, `popover`, `menu`,
`menu-item`, `dialog`, `find-panel`, `scroller`, `content`, `bubble-menu`, `suggestion-menu`,
`status-bar`, `draft-banner`, `toast`.

## No styles at all

`unstyled` renders the same markup without Lipikit's classes. Style the `data-part` attributes, and
keep `lipikit/behaviour.css` for the few rules the editor needs to work.

## Icons and components

```tsx
<LipikitEditor icons={{ bold: <MyBoldIcon /> }} components={{ Button: MyButton }} />
```

`Button` gets `ButtonProps` and `Dialog` gets `DialogProps`; spread the other props on your
`<button>` so it keeps its accessible name and state.
