# Design system

The editor must look finished out of the box and disappear into any brand with a
few token changes. Read this before any styling or component work.

## Principles

1. **The text is the interface.** Chrome is quiet; content has the contrast.
2. **One row, never a wall.** What does not fit moves into the `+` menu.
3. **Nothing jumps.** Menus, uploads and pasting never move the reader.
4. **Keyboard equals mouse.** Every action is reachable and announced.

## Tokens

Four tiers, all CSS custom properties prefixed `--lipikit-`:

| Tier      | Example                                             | Who changes it                               |
| --------- | --------------------------------------------------- | -------------------------------------------- |
| base      | `--lipikit-background`, `--lipikit-primary`         | **integrators**: a few colours make the rest |
| primitive | `--lipikit-violet-600`                              | rarely: the raw palette                      |
| semantic  | `--lipikit-color-accent`, `--lipikit-color-surface` | theming one kind of thing                    |
| component | `--lipikit-toolbar-bg`, `--lipikit-button-radius`   | fine-tuning one part                         |

A part reads its component token, which falls back to a semantic one; semantic
colours are built from the base colours when those are set, else from the primitives.

Base and component tokens are **never declared** by the editor, only read. That is what lets them
come in from `:root`, `.dark` or any element around it, and it is why an editor without them looks
as it always did. See [ADR 8](docs/adr/0008-base-colours-from-the-page.md).

Base set: `background`, `foreground`, `primary`, `primary-foreground`, `border`.

Component set: `root-{radius,border}`, `toolbar-{bg,text,border,padding,offset}`,
`menubar-{bg,text}`, `button-{size,radius,hover-bg,hover-text,active-bg,active-text}`,
`content-{bg,padding,size,leading}`, `callout-padding`, `input-bg`,
`popover-{bg,border,radius}`, `dialog-bg`, `status-{bg,text}`, `comments-width`, `font-heading`,
`editor-{min-height,max-height}`.

Semantic set: `color-{surface,surface-raised,surface-sunken,text,text-muted,
border,border-strong,accent,accent-hover,accent-text,accent-contrast,danger,danger-contrast,
warning,success,selection,hover,focus,scrim,shade,handle,handle-ring}`, `radius-{sm,md,lg}`, `space-{1..6}`, `font-{ui,content,mono}`,
`text-{xs,sm,md}`, `shadow-popover`, `z-{toolbar,popover,dialog,toast}`,
`duration-fast`.

A new token is added to `ThemeToken` in `packages/react/src/editor/theme.ts` and to the theming page;
`theme.test.ts` compares the type with the stylesheet. A colour with `light-dark()` belongs in the
first rule of `tokens.css`, from which the build registers its light value.

Content colours (`--lipikit-ink-*`, `--lipikit-mark-*`) are stored by name in the
document, so published text follows the reader's theme. Each has a light and a
dark value that pass WCAG AA on its surface.

## Cascade

All CSS is inside layers `lipikit.tokens`, `lipikit.base`, `lipikit.components`.
Unlayered CSS of the host page always wins; no `!important`, no ids.

## Theming

- `data-theme="light|dark"` on the root, or `auto` (follows
  `prefers-color-scheme`), or `inherit` (follows the nearest `.dark`, `.light`, `[data-theme]` or
  `[data-bs-theme]`, else the page's `color-scheme`).
- `contrast`: `auto` follows `prefers-contrast`, `more` always gives at least 7:1 and `no-preference` never does. `forced-colors` is
  respected.
- `radius` sets the corners with one word or a length.
- `theme={{ colors: { primary: '#e11d48' } }}` sets base colours, and `tokens` any other, inline. A
  colour is one string or `{ light, dark }`.
- Text on a colour the integrator chose (a main button, the toolbar) is black or white, whichever
  reads better, unless they set it.
- `unstyled` renders the same markup without Lipikit's classes, so none of its
  styles apply.

## Anatomy and styling hooks

Every part has a class `lipikit-<part>` and `data-part="<part>"`; state is
`data-state`, `data-active`, `data-disabled`. `classNames={{ part: '…' }}` adds
classes. Parts: `root`, `toolbar`, `toolbar-group`, `button`,
`split-button`, `popover`, `menu`, `menu-item`, `dialog`, `find-panel`,
`menubar`, `scroller`, `content`, `bubble-menu`, `suggestion-menu`, `status-bar`, `draft-banner`, `toast`.

## Behaviour

- **Toolbar**: tools that do one kind of thing share a button with ▾. The button
  does the usual or last chosen thing; the arrow lists the rest. `bold`,
  `italic` and `link` stay in the bar on every width. Each tool is in the bar or
  in `+`, never both, never neither.
- **Menus and panels** start where their whole button starts, not at its ▾. Without room at the side they
  move back only as far as needed. The `+` menu, last in the bar, ends where its button ends.
- **Bubble menus** sit above their target, else below, never outside the visible
  text, and leave with their target.
- **Dialogs** return focus to the text. Find and replace is a row under the
  toolbar so the text stays visible.
- **Full screen** uses the top layer; `Esc` closes what is on top first.
- **Touch**: targets are at least 44×44 px on coarse pointers.
- **Responsive**: usable from 320 px; secondary controls collapse into `+`.
- **Motion**: respects `prefers-reduced-motion`.
- **RTL**: logical CSS properties only (`margin-inline`, `inset-inline`).

## Accessibility bar

WCAG 2.2 AA. The toolbar follows the WAI-ARIA toolbar pattern (one tab stop,
arrow keys). Menus, listboxes and dialogs follow their APG patterns:
a row that is on or off is a `menuitemcheckbox`, one of several a `menuitemradio`. axe must
report nothing on any surface.
