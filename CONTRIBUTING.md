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
commitlint. Authorship rules are in [AGENTS.md](AGENTS.md#git-identity-hard-rule).

## Pictures of the editor

`e2e/visual.spec.ts` compares how the editor looks with the pictures in
`e2e/__screenshots__/` (Chromium, one bundled font). After a wanted change of
look, run `pnpm test:e2e -g looks --update-snapshots`, look at the new
pictures, and commit them.

## Changesets

A change to the public API also changes `etc/*.api.md`: run `pnpm build &&
pnpm api:update` and commit the result.

A change that users can notice needs `pnpm changeset`. All packages are
versioned together.

## Branches

Trunk-based: `main` is always ready to release. A change comes in a short-lived branch and a pull
request with green checks, never straight to `main`.

## Documentation site

`apps/docs` is a Docusaurus site and its API pages are generated from the source; `apps/storybook` is
the design system catalogue, published under `/storybook/`. Every push to `main` builds and publishes
both. A new page needs a `description` of its own, which `pnpm docs:check` looks for.
`node apps/docs/scripts/images.mjs` draws the sharing picture.

## Releases

Merging the "chore: version packages" pull request publishes to npm. The first release, the later
ones, release notes and what to do when something goes wrong are in
[docs/RELEASE.md](docs/RELEASE.md) (in Bengali).
