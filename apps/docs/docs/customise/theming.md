---
slug: /theming
title: Theming
description: 'Give the Lipikit editor the colours of your site, in light and dark: base colours, toolbar, shadcn, Tailwind, Bootstrap and every design token.'
keywords: [editor theming, dark mode, design tokens, shadcn, tailwind, bootstrap]
---

Set nothing and the editor has its own light and dark look. Everything below changes only what you
name; the rest stays as it is.

| You want                               | Use                                                           |
| -------------------------------------- | ------------------------------------------------------------- |
| the editor in the colours of your site | [the base colours in your CSS](#use-the-colours-of-your-site) |
| other colours for one editor           | [`theme.colors`](#colours-for-one-editor)                     |
| one part changed, such as the toolbar  | [a part's token](#change-one-part)                            |
| other corners, sizes or fonts          | [a token](#every-token)                                       |
| your own classes, icons or buttons     | [`classNames`, `icons` and `components`](#classes-per-part)   |

Working editors with code to copy are in the [theme demos](/demos/theme/your-colours). The
[playground](/playground) has every colour to try, and writes the code for you.

## Light and dark

By default the editor follows what is around it: the nearest `.dark` or `.light` class,
`data-theme="dark"` or `data-bs-theme="dark"`. With none of these it follows the `color-scheme` of
your page.

```tsx
<LipikitEditor theme={{ mode: 'dark' }} /> // 'light' | 'dark' | 'auto' | 'inherit' (default)
```

`auto` follows the reader's system setting.

## Use the colours of your site

Five base colours make the whole editor match: panels, toolbar, borders, hover and text on buttons
are made from them. Set them once in your CSS, for light and for dark, and every editor and every
published text takes them.

```css
:root {
  --lipikit-background: #fffdf7;
  --lipikit-foreground: #1c1917;
  --lipikit-primary: #0f766e;
  --lipikit-border: #e7e5e4;
}
.dark {
  --lipikit-background: #1c1917;
  --lipikit-foreground: #f5f5f4;
  --lipikit-primary: #5eead4;
  --lipikit-border: #44403c;
}
```

| Base colour                    | What it colours                                                        |
| ------------------------------ | ---------------------------------------------------------------------- |
| `--lipikit-background`         | behind the text; toolbar and panels get a shade of it                  |
| `--lipikit-foreground`         | the text; quiet texts and icons get a softer one                       |
| `--lipikit-primary`            | main buttons, links, focus and what is on                              |
| `--lipikit-primary-foreground` | the text on a main button; else black or white, whichever reads better |
| `--lipikit-border`             | every line and frame                                                   |

Each one is optional. Set `--lipikit-background` and `--lipikit-foreground` together, so the text
stays readable.

### shadcn/ui and Tailwind CSS 4

```css
.lipikit-root,
.lipikit-content {
  --lipikit-background: var(--background);
  --lipikit-foreground: var(--foreground);
  --lipikit-primary: var(--primary);
  --lipikit-primary-foreground: var(--primary-foreground);
  --lipikit-border: var(--border);
}
```

With Tailwind CSS 3 the shadcn variables hold only numbers: write `hsl(var(--background))`. Without
shadcn, use your palette: `--lipikit-primary: var(--color-teal-700);`.

### Bootstrap 5

```css
.lipikit-root,
.lipikit-content {
  --lipikit-background: var(--bs-body-bg);
  --lipikit-foreground: var(--bs-body-color);
  --lipikit-primary: var(--bs-primary);
  --lipikit-border: var(--bs-border-color);
  --lipikit-toolbar-bg: var(--bs-tertiary-bg);
}
```

### Any other framework

Point the base colours at your framework's variables in the same way. Do it on `.lipikit-root` and
`.lipikit-content`, not on `:root`: a variable inside a variable is read where it is written, so only
there does it follow a dark section of the page.

## Colours for one editor

```tsx
<LipikitEditor
  theme={{
    colors: {
      background: { light: '#fffdf7', dark: '#1c1917' },
      foreground: { light: '#1c1917', dark: '#f5f5f4' },
      primary: '#0f766e',
      toolbar: { light: '#f5f5f4', dark: '#292524' },
    },
  }}
/>
```

A string is used in light and in dark; `{ light, dark }` sets each. The names are `background`,
`foreground`, `primary`, `primaryForeground`, `border` and `toolbar`. They win over the CSS of your
site. For the web component, set the same variables in CSS on `lipikit-editor`, or pass `theme` in
its `options`.

## Change one part

The toolbar only, for every editor of the site:

```css
:root {
  --lipikit-toolbar-bg: #14532d;
}
.dark {
  --lipikit-toolbar-bg: #052e16;
}
```

The icons turn white or black by themselves, whichever can be read. Set `--lipikit-toolbar-text` to
choose. Or in React, with the same token names without `--lipikit-`:

```tsx
<LipikitEditor
  theme={{
    tokens: {
      'toolbar-bg': { light: '#14532d', dark: '#052e16' },
      'button-active-bg': '#facc15',
      'button-active-text': '#000000',
      'button-radius': '999px',
    },
  }}
/>
```

A misspelt name is a type error.

## High contrast

When the reader's system asks for more contrast, texts, borders and colours reach 7:1, in light and
in dark. Choose it yourself, or turn it off:

```tsx
<LipikitEditor theme={{ contrast: 'more' }} /> // 'auto' (default) | 'more' | 'no-preference'
```

On a published page, put `data-contrast="more"` on the element with `lipikit-content`. The base
colours step aside while high contrast is on. Tokens you set by name (`color-…`) still win.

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

## Every token

Every colour, radius, space and font is a CSS custom property starting with `--lipikit-`.

### One part

These are never set by the editor, so they work from `:root`, `.dark` or any element around it. What
you leave out follows the colours of the whole editor.

| Token                                            | Part                              |
| ------------------------------------------------ | --------------------------------- |
| `root-border`, `root-radius`                     | the frame                         |
| `toolbar-bg`, `toolbar-text`, `toolbar-border`   | the toolbar and its lines         |
| `toolbar-padding`                                | the room around the buttons       |
| `toolbar-offset`                                 | the height of your fixed header   |
| `menubar-bg`, `menubar-text`                     | the menu bar; else as the toolbar |
| `button-hover-bg`, `button-hover-text`           | a button under the mouse          |
| `button-active-bg`, `button-active-text`         | a button that is on               |
| `button-radius`, `button-size`                   | toolbar buttons                   |
| `content-bg`                                     | behind the text only              |
| `content-padding`                                | the room around the text          |
| `content-size`, `content-leading`                | letter size and line height       |
| `callout-padding`                                | inside a note                     |
| `editor-min-height`, `editor-max-height`         | the height of the text area       |
| `input-bg`                                       | fields and lists to choose from   |
| `popover-bg`, `popover-border`, `popover-radius` | menus and panels                  |
| `dialog-bg`                                      | windows                           |
| `status-bg`, `status-text`                       | the word count line               |
| `comments-width`                                 | the comments panel                |
| `font-heading`                                   | headings                          |

On touch screens `button-size` stays 44 px, so a finger can hit it.

### A fixed header

If your site has a header that stays at the top, give its height. The toolbar then stops under it,
and menus open below it:

```css
:root {
  --lipikit-toolbar-offset: 64px;
}
```

### The whole editor

Set these on the editor itself, because it declares them there:

```css
.lipikit-root,
.lipikit-content {
  --lipikit-radius-lg: 4px;
  --lipikit-font-ui: 'Inter', sans-serif;
  --lipikit-color-danger: light-dark(#be123c, #fda4af);
}
```

- **Surfaces**: `color-surface`, `color-surface-raised` (panels), `color-surface-sunken` (bars)
- **Text and lines**: `color-text`, `color-text-muted`, `color-border`, `color-border-strong`
- **Accent**: `color-accent`, `color-accent-hover`, `color-accent-text` (links), `color-accent-contrast`
  (text on it), `color-selection`, `color-hover`, `color-focus`
- **Messages**: `color-danger`, `color-danger-contrast`, `color-warning`, `color-success`
- **Over the page or a picture**: `color-scrim`, `color-shade`, `color-handle`, `color-handle-ring`
- **Colours writers choose**: `ink-…` for text and `mark-…` for highlight, each `gray`, `red`,
  `orange`, `yellow`, `green`, `blue`, `purple` and `pink`
- **Shape and type**: `radius-sm`/`md`/`lg`, `space-1` … `space-6`, `font-ui`, `font-content`,
  `font-mono`, `text-xs`/`sm`/`md`, `shadow-popover`, `duration-fast`
- **Layers**: `z-toolbar` (10, under a header of yours), `z-popover` (1100), `z-dialog` (1200),
  `z-toast` (1300)

The stylesheet lives in CSS cascade layers, so any CSS of yours wins without `!important`. The
other side of that: a global rule of your site, such as `button { … }`, also applies to the
editor's buttons. If that gets in the way, put your global or framework CSS in a layer of its own.

### Readable text colours

When a writer picks a colour of their own, the editor warns if it is hard to read on its light or
dark background. It reads your colours itself. Publish on another background? Say so:

```tsx
<LipikitEditor theme={{ backgrounds: { light: '#fef3c7', dark: '#0c0a09' } }} />
```

## Classes per part

Each part has a `data-part` attribute and a `lipikit-<part>` class. Add your own classes with
`classNames`:

```tsx
<LipikitEditor classNames={{ root: 'shadow-lg', content: 'prose' }} />
```

Parts: `root`, `menubar`, `toolbar`, `toolbar-group`, `button`, `split-button`, `popover`, `menu`,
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
