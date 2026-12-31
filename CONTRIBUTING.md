# Contributing

## Setup

```sh
pnpm install
pnpm dev
```

The Node version is in `.nvmrc`. Folders, commands, a new tool or plugin, tests and debugging are in
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Commits

[Conventional Commits](https://www.conventionalcommits.org), checked by
commitlint in a git hook and in CI. **A commit is the release note**: `fix` and `feat` publish a new version, and
their first line is what users read, so write what they notice. Work on the docs, tests or tools is `docs`,
`test`, `ci` or `chore`, and publishes nothing. A breaking change has a `!` and a `BREAKING CHANGE:` footer that
says what to write instead. When a pull request is squashed, its title is the commit.

Authorship rules are in [AGENTS.md](AGENTS.md#git-identity-hard-rule).

## Pictures of the editor

`e2e/visual.spec.ts` compares how the editor looks with the pictures in
`e2e/__screenshots__/` (Chromium, one bundled font). After a wanted change of
look, run `pnpm test:e2e -g looks --update-snapshots`, look at the new
pictures, and commit them.

## Public API

A change to the public API also changes `etc/*.api.md`: run `pnpm build && pnpm api:update` and commit the
result.

## Branches

Trunk-based: `main` is always ready to release. A change comes in a short-lived branch and a pull
request with green checks, never straight to `main`. GitHub does not run the browser tests by itself: run
`pnpm test:all` before the merge.

## Documentation site

`apps/docs` is a Docusaurus site and its API pages are generated from the source; `apps/storybook` is
the design system catalogue, published under `/storybook/`. Every push to `main` builds and publishes
both. A new page needs a `description` of its own, which `pnpm docs:check` looks for.
`node apps/docs/scripts/images.mjs` draws the sharing picture.

## Releases

Merging to `main` releases by itself: version, notes, GitHub Release and npm. The kinds of commits, the first
release, pre-releases and what to do when something goes wrong are in [docs/RELEASE.md](docs/RELEASE.md) (in
Bengali).
