# Development guide

How to work on Lipikit day to day. What the parts are and why is in
[ARCHITECTURE.md](../ARCHITECTURE.md); how it should look and behave is in
[DESIGN.md](../DESIGN.md); the rules for a change are in [CONTRIBUTING.md](../CONTRIBUTING.md) and
[AGENTS.md](../AGENTS.md).

## Set up

You need Node (the version in `.nvmrc`; at least the one under `engines` in `package.json`) and pnpm
(Corepack takes the version in `package.json`).

```sh
corepack enable
pnpm install      # also installs the git hooks
pnpm dev          # the playground at http://localhost:5173
```

`pnpm dev` reads the source of every package, not the build, so a change in any of them shows at
once.

## Where things are

| Folder              | What                                                                              |
| ------------------- | --------------------------------------------------------------------------------- |
| `packages/core`     | the editor without a screen: plugins, tools, commands, content rules              |
| `packages/react`    | everything that is drawn: toolbar, menus, windows                                 |
| `packages/themes`   | tokens and CSS, for the editor and for published text                             |
| `packages/element`  | `<lipikit-editor>`, the React editor in a custom element                          |
| `packages/server`   | the sanitizer and other helpers for a server                                      |
| `packages/lipikit`  | one install that brings the above                                                 |
| `packages/plugin-*` | features a site adds itself; they never import React                              |
| `apps/playground`   | the page for development and browser tests                                        |
| `apps/docs`         | the documentation site                                                            |
| `apps/storybook`    | the catalogue of the design system                                                |
| `examples`          | small apps, written as a user would; `demos` is the code of the docs site's demos |
| `e2e`               | browser tests                                                                     |
| `etc`               | the public API written down; CI fails when it changes unnoticed                   |

Inside `core/src/plugins` and `react/src` there is one folder per feature or part of the screen, with
its tests beside it ([why](adr/0005-one-folder-per-feature.md)); `themes/src/editor` has one CSS file
per part. To find the code of
something you see, search for its text in `packages/core/src/i18n/en.ts` and then for that key.

## Commands

| Command                              | What it does                                                          |
| ------------------------------------ | --------------------------------------------------------------------- |
| `pnpm dev`                           | the playground                                                        |
| `pnpm test`, `pnpm test:watch`       | unit and component tests (Vitest)                                     |
| `pnpm docs:samples`                  | type-checks the code in the guides and READMEs                        |
| `pnpm bench`                         | how long one letter takes in a long text (build the playground first) |
| `pnpm test:e2e`                      | browser tests (Playwright) in Chromium and a phone                    |
| `pnpm test:e2e:all`                  | the same in Firefox and WebKit too                                    |
| `pnpm test:all`                      | every test there is: `verify`, then all browsers                      |
| `pnpm build`                         | all packages, apps and examples; unchanged ones come from a cache     |
| `pnpm verify`                        | everything but the browser tests, as on GitHub                        |
| `pnpm build && pnpm api:update`      | writes the public API to `etc/`                                       |
| `pnpm docs:dev`, `pnpm storybook`    | the documentation site, the catalogue                                 |
| `pnpm docs:build && pnpm docs:check` | builds the site and checks its links, titles and descriptions         |

One file or one test:

```sh
pnpm test packages/plugin-math
pnpm test -t "keeps a comment"
pnpm test:e2e e2e/menus.spec.ts -g "link"
```

## The playground

The address chooses the setup, so a bug can be shared as a link. They can be combined:
`/?plugins&locale=bn&theme=dark`.

| In the address                 | What it does                                                         |
| ------------------------------ | -------------------------------------------------------------------- |
| `preset=minimal`               | a preset: `minimal`, `basic`, `blog`, `document` or `full` (default) |
| `toolbar=bold italic \| link`  | a toolbar of your own                                                |
| `plugins`                      | all plugin packages                                                  |
| `locale=bn`, `dir=rtl`         | language and direction                                               |
| `theme=dark`, `contrast`       | dark, high contrast                                                  |
| `colors={"primary":"#0f766e"}` | `theme.colors`, as JSON                                              |
| `radius=none`                  | corners: `none`, `sm`, `md`, `lg` or a length                        |
| `inline`                       | editing in place, with a floating toolbar                            |
| `limit=100`                    | a character limit                                                    |
| `autosave=key`                 | drafts kept in the browser under this key                            |
| `warn`                         | asks before the page is left with unsaved changes                    |
| `upload=save`, `upload=none`   | files stored on save, or no `upload` function at all                 |
| `own`                          | an example of your own options, window and media library             |
| `form`                         | an editor inside a form                                              |
| `collab=room&user=Ada`         | two tabs with the same room write together                           |
| `ai=slow`                      | an assistant that takes its time (with `plugins`)                    |
| `visual`                       | the bundled font of the picture tests                                |

## Add a tool

A built-in tool lives in its feature's folder in `packages/core/src/plugins`. A tool is data and
functions; it never draws itself.

```ts
import { definePlugin } from '../../kernel/define';

export const stampPlugin = definePlugin({
  name: 'stamp',
  tools: [
    {
      id: 'stamp', // the name used in a toolbar string
      label: 'tool.stamp', // a message key
      icon: 'calendar',
      group: 'insert',
      section: 'insert', // its heading in the + menu
      run: ({ editor, locale }) => {
        const text = new Date().toLocaleDateString(locale);
        editor.chain().focus().insertContent({ type: 'text', text }).run();
      },
    },
  ],
});
```

1. Add the plugin to the list in `packages/core/src/kernel/kit.ts`, and the id to a preset in
   `packages/core/src/presets`: to `toolbar` or `moreMenu`, never both.
2. Add the text to `i18n/en.ts` **and** `i18n/bn.ts`. TypeScript says when one is missing; in a plugin
   package, keep both by hand.
3. A new icon goes into `packages/react/src/icons.tsx`.
4. Does it write HTML that was not there before? Allow it in the content rules and the sanitizer
   (`packages/server/src`), and test that it stays, and that something harmful in its place does not.
5. Does it need the outside world? Take it as an adapter, and hide the tool with `isAvailable` when it
   is missing.
6. Finish it: a unit test, a browser test if it is drawn, a row in FEATURES.md, the docs page,
   and `pnpm build && pnpm api:update` if an export changed.

A window of fields needs no React: `ui.openDialog('form', …)`, as `packages/plugin-math` does.
Anything more is a component in `packages/react/src/dialogs`, styled in `packages/themes/src/editor`.

## Add a plugin package

For a feature that not everyone wants or that brings a heavy dependency. Copy `packages/plugin-math`,
the smallest complete one, and change:

- `package.json`: name, description, keywords, dependencies. A library that the user's page loads as
  well is a `peerDependency`. The version stays the one all packages share.
- `src/index.ts`: a function that returns a `LipikitPlugin`, with its words in `src/messages.ts`, in
  `en` and `bn`.
  It depends on `@lipikit/core` and never on React.
- Around it: a limit in `.size-limit.json`, the playground, a docs page with a place in
  `apps/docs/sidebars.ts`, rows in README.md and FEATURES.md.

`pnpm install` links it. A new package must be published once by hand before the workflow can do it:
see [RELEASE.md](RELEASE.md).

## A new demo

1. `examples/demos/src/<group>/<name>.tsx`: one component that stands on its own, imports only packages
   and its own CSS, and scopes that CSS under a class (all pages share one stylesheet).
2. `apps/docs/demos/<group>/<name>.mdx`: a title and description no other page has, and
   `<Demo of={…} title="…">` around the code blocks. `file=…` takes the code from `examples/`; the first
   file is what **Copy code** gives.
3. Its place in `apps/docs/sidebars.demos.ts`. The list of all demos and `e2e/docs.spec.ts` find it there.

## Tests

- **Unit and component** (`packages/*/src/**/*.test.ts`): jsdom, on the source. Commands, HTML in and
  out, error paths. jsdom has no layout, so nothing about size or place.
- **Browser** (`e2e/`): on the built playground, in Chromium and a phone; `pnpm test:e2e:all` adds Firefox
  and WebKit. **GitHub does not run them by itself**, they took over 15 minutes there: run
  `pnpm test:all` before a merge. `.github/workflows/e2e.yml` says how to turn them on again.
  `e2e/helpers.ts` has what most tests need, and fails a test on any error in the console.
  `docs.spec.ts` opens every demo of the built documentation site.
- **Pictures** (`e2e/visual.spec.ts`): see [CONTRIBUTING.md](../CONTRIBUTING.md#pictures-of-the-editor).
- **Types and packages**: `pnpm smoke` installs the packed packages in an empty app.

A fix starts with a test that fails. Wait for a condition (`expect.poll`, `vi.waitFor`), not for a
time. Never skip or weaken a test to get a change in.

The browser tests build the project and the documentation site first, unless a server already runs on its port (5173 to 5176) – then stop or
rebuild it yourself, or you test the old code. `LIPIKIT_CHROMIUM=/path/to/chromium` uses a browser you
have; `pnpm exec playwright install` brings all of them.

## Find a bug

- **What does the document hold?** The playground shows its HTML under the editor. In the console,
  `document.querySelector('.lipikit-content').editor.getJSON()` shows the document, and
  `.editor.state.selection` the selection.
- **Something disappears on save or load.** Look at the content rules first
  (`packages/core/src/content`), then at the sanitizer. The editor and the server read the same rules.
- **It works in the editor and not on the site.** The files in `themes/src/editor` style the editor, `content.css` the
  published text. Something shown in both is in both.
- **It works in `pnpm dev` and not in an app.** `dev` reads the source and an app reads `dist`: run
  `pnpm build`, then `pnpm smoke`.
- **A failed browser test:** `pnpm test:e2e <file> --trace on`, then
  `pnpm exec playwright show-trace <the trace.zip it names>`.
- **`pnpm size` fails.** `core` is close to its limit. Look for an import that brings too much, or put
  the feature in `react` or in a plugin package. Raise a limit only on purpose, and say why.

## Commit

```sh
git switch -c fix/link-card
pnpm verify
git commit -m "fix(react): keep the link card inside the page"
```

[Conventional Commits](https://www.conventionalcommits.org): `feat`, `fix`, `docs`, `refactor`,
`test`, `chore`. Lines of the body have at most 100 characters. The hooks check the message, the
author and the format; don't bypass them. Then open a pull request to `main`.
