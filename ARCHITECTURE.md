# Architecture

Lipikit is a framework-independent rich text editor platform built on
[TipTap](https://tiptap.dev) / [ProseMirror](https://prosemirror.net). This file
is the blueprint: code follows it, and a change that does not fit it changes
this file first (with an ADR when the decision is significant).

## Goals

1. **Everything is replaceable.** Toolbar, tools, icons, text, colours, layout,
   content rules and external services are data or interfaces, never constants
   buried in a component.
2. **Works everywhere.** A headless core, a React UI, a custom element for every
   other stack, and a server library for trusting nothing.
3. **One source of truth for content.** The editor and the server sanitizer read
   the same content rules, so they cannot disagree.
4. **Safe by default.** Nothing the browser sends is trusted; no secrets ever
   live in the packages.

## Packages

| Package            | Depends on           | Owns                                                                                |
| ------------------ | -------------------- | ----------------------------------------------------------------------------------- |
| `@lipikit/core`    | TipTap, ProseMirror  | kernel, plugin API, content rules, extensions, commands, tools, i18n. **No React.** |
| `@lipikit/themes`  | nothing              | design tokens, editor CSS, published-content CSS                                    |
| `@lipikit/react`   | core, React (peer)   | `<LipikitEditor/>`, compound components, hooks, UI primitives                       |
| `@lipikit/element` | react (bundled)      | `<lipikit-editor>` custom element and the CDN bundle                                |
| `@lipikit/server`  | core (DOM-free only) | HTML sanitizer, plain text, reading time, published-page helpers                    |
| `lipikit`          | the above            | `npm i lipikit`: `.`, `/element`, `/server`, `/core`, `/styles.css`                 |

Heavy or optional features ship as their own packages: `plugin-markdown`, `plugin-math`,
`plugin-pages`, `plugin-docx`, `plugin-comments`, `plugin-track-changes`, `plugin-collaboration`
and `plugin-ai`. A plugin package depends on core, never on React. A plugin
that lets others change the text while it is edited says `shared: true`: history is then its own,
content is never set from outside, and uploads started elsewhere are left alone. An empty
placeholder package is never published.

### Dependency rule

```
lipikit ─► element ─► react ─► core ◄─ server
                      │        ▲
                      ▼        │
                    themes   plugin-*
```

Arrows point only downwards/inwards. `core` imports no UI library; `server`
imports only the DOM-free entries `@lipikit/core/content` and
`@lipikit/core/highlight` (the code grammars, shared so published code is
coloured as in the editor). ESLint (`no-restricted-imports`) enforces this.

## Layers inside `core`

```
core/src/
  content/     pure data + pure functions: colours, fonts, sizes, list styles, embeds,
               URL rules, document schema. No DOM, no TipTap. Shared with the server.
  highlight/   the code grammars. No DOM, no TipTap. Shared with the server.
  kernel/      plugin registry, editor factory, config resolution, stored output
  storage/     autosave, drafts and preferences in the browser
  i18n/        message catalogue and translate()
  plugins/     one folder per feature (feature-first):
     <feature>/  tools.ts  commands.ts  nodes.ts  index.ts  *.test.ts, as it needs them
  presets/     named bundles of plugins + toolbar
  index.ts     the only public entry
```

## Plugin model (microkernel)

Every built-in feature is written against the same public API a user has.

```ts
definePlugin({
  name: 'callout',
  extensions: ({ content, t }) => [Callout],
  tools: [calloutTool],
  blocks: [calloutBlock],        // entries of the "/" menu
  messages: { en: {…}, bn: {…} },
});
```

- **Extension**: what the document may contain and how keys behave.
- **Tool**: a button, toggle, dropdown or panel, addressed by id from a toolbar
  string. A tool is plain data plus functions of a `ToolContext`; it names its
  icon and label by key, so any UI can draw it.
- **Block**: an insertable block shown in the `/` menu.
- **Status entry**: an item in the line under the text, drawn as plain DOM.
- **UI contributions** (dialogs, panels, controls) are named by a tool and drawn
  by the UI from its `dialogs`, `panels` and `controls` props, so `core` stays
  headless.

A later plugin with the same tool or block id replaces the earlier one. That is
the supported way to override a built-in.

## Configuration

```
defaults ──► preset ──► user options ──► resolved (immutable for the editor's life)
```

- `content`: rules about the document (shared with the server).
- `toolbar`, `moreMenu`, `shortcuts`, `messages`, `theme`: presentation.
- `adapters`: ports to the outside world.

## Ports and adapters

| Port           | Used for                          | Without it                                     |
| -------------- | --------------------------------- | ---------------------------------------------- |
| `media.upload` | storing files of the device       | files are shown but can't be saved, and say so |
| `media.pick`   | a media library                   | the library choices are hidden                 |
| `mentions`     | people or things typed after `@`  | `@` is an ordinary character                   |
| `preview`      | showing text as the site shows it | the preview tool is not shown                  |
| `storage`      | per-user preferences              | `localStorage`, guarded                        |

A tool whose port is not configured is **not shown**; `media.upload` is the exception above. Comments,
collaboration and AI take their store, provider or model as an option of their own plugin. Adapters receive an
`AbortSignal` where work can be cancelled.

## Data flow

```
keys / tools ─► command ─► ProseMirror transaction ─► state
                                                        ├─► onChange (JSON or HTML)
                                                        └─► tool state ─► UI
save ─► HTML ─► server sanitize (same content rules) ─► store ─► content.css
```

The server sanitizer is the trust boundary. The editor's own checks are a
convenience.

## Stored HTML contract

Published HTML must stay readable across versions: `p.lede`, `div.callout`,
`figure[data-kind="mediaImage|mediaVideo|videoEmbed|audioFile"]`,
`figure[data-align]`, `figure[data-decorative]`, `[data-indent]`, `ul[data-type="taskList"]`. Changing any
of these is a breaking change and needs a migration note.

## Public API and versioning

- Only what `index.ts` (or a documented subpath) exports is public.
- The public API of `core`, `react`, `element` and `server` is written down in `etc/*.api.md`.
  CI fails when it changes without that file changing (`pnpm api:update`).
- SemVer. All packages share one version (from the commits, [ADR 0009](docs/adr/0009-releases-from-commits.md)). While `0.x`,
  breaking changes ship in a minor and are listed in the changelog.

## Quality gates

`pnpm verify` = format → lint → typecheck → unit tests → build → package checks
(`publint`, `are-the-types-wrong`, size limits) → a smoke test that installs the packed
packages into a new React 18 app and type-checks them. Browser behaviour is covered by
Playwright against `apps/playground` (and `examples/vue` for two-way binding), with axe on
every surface. It runs on a computer (`pnpm test:all`); on GitHub only when started by hand.

## Apps and examples

| Folder            | What it is                                                            |
| ----------------- | --------------------------------------------------------------------- |
| `apps/playground` | the app for development and browser tests                             |
| `apps/docs`       | the documentation site; its API pages are generated from the source   |
| `apps/storybook`  | the design system catalogue: the editor, its parts, tokens and icons  |
| `examples/*`      | Vite + React, Next.js, Vue and plain HTML, as a user would write them |

## Decisions

See [docs/adr](docs/adr/).

## Implementation status

The feature-by-feature state is in [FEATURES.md](FEATURES.md).
