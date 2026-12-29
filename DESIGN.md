# Design system

The editor must look finished out of the box and disappear into any brand with a
few token changes. Read this before any styling or component work.

## Principles

1. **The text is the interface.** Chrome is quiet; content has the contrast.
2. **One row, never a wall.** What does not fit moves into the `+` menu.
3. **Nothing jumps.** Menus, uploads and pasting never move the reader.
4. **Keyboard equals mouse.** Every action is reachable and announced.

## Tokens

Three tiers, all CSS custom properties prefixed `--kolom-`:

| Tier      | Example                                         | Who changes it           |
| --------- | ----------------------------------------------- | ------------------------ |
| primitive | `--kolom-violet-600`                            | rarely: the raw palette  |
| semantic  | `--kolom-color-accent`, `--kolom-color-surface` | **integrators**, theming |
| component | `--kolom-toolbar-bg`, `--kolom-button-radius`   | fine-tuning one part     |

A component reads component tokens, which default to semantic ones, which
default to primitives. CSS never hardcodes a colour, radius, spacing or font.

Semantic set: `color-{surface,surface-raised,surface-sunken,text,text-muted,
border,border-strong,accent,accent-text,accent-contrast,danger,warning,success,
selection,focus}`, `radius-{sm,md,lg}`, `space-{1..6}`, `font-{ui,content,mono}`,
`text-{xs,sm,md}`, `shadow-popover`, `z-{toolbar,popover,dialog,toast}`,
`duration-fast`.

Content colours (`--kolom-ink-*`, `--kolom-mark-*`) are stored by name in the
document, so published text follows the reader's theme. Each has a light and a
dark value that pass WCAG AA on its surface.

## Cascade

All CSS is inside layers `kolom.tokens`, `kolom.base`, `kolom.components`.
Unlayered CSS of the host page always wins; no `!important`, no ids.

## Theming

- `data-theme="light|dark"` on the root, or `auto` (follows
  `prefers-color-scheme`), or `inherit` (follows the nearest `.dark` / `[data-theme]`).
- High contrast follows `forced-colors`.
- `theme={{ tokens: { accent: '#e11d48' } }}` sets semantic tokens inline.
- `unstyled` renders the same markup with no Kolom classes applied by CSS.

## Anatomy and styling hooks

Every part has a class `kolom-<part>` and `data-part="<part>"`; state is
`data-state`, `data-active`, `data-disabled`. `classNames={{ part: '…' }}` adds
classes. Parts: `root`, `menubar`, `toolbar`, `toolbar-group`, `button`,
`split-button`, `popover`, `menu`, `menu-item`, `dialog`, `find-panel`,
`content`, `bubble-menu`, `slash-menu`, `status-bar`, `toast`.

## Behaviour

- **Toolbar**: tools that do one kind of thing share a button with ▾. The button
  does the usual or last chosen thing; the arrow lists the rest. `bold`,
  `italic` and `link` stay in the bar on every width. Each tool is in the bar or
  in `+`, never both, never neither.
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
arrow keys). Menus, listboxes and dialogs follow their APG patterns. axe must
report nothing on any surface.
