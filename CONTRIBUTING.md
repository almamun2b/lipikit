# Contributing

## Setup

Node ≥ 22.18 and pnpm (the version in `package.json`).

```sh
pnpm install
pnpm dev
```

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

Trunk-based. Until `0.1.0` the maintainer commits to `main`; after that `main`
is protected and changes arrive by pull request with green checks.

## Releases

`release.yml` keeps a "chore: version packages" pull request open while
changesets are waiting. Merging it publishes to npm with provenance. Publishing
is off until the repository variable `RELEASE_ENABLED` is `true`.

GitHub does not start workflows on a pull request that a workflow opened, so run
CI on the version pull request by hand (**Actions → CI → Run workflow**) before
you merge it.

### Documentation site

`apps/docs` is a Docusaurus site; `pnpm docs:dev` runs it and `pnpm docs:build`
builds it into `apps/docs/build`. The API pages are generated from the source.
`apps/storybook` is the design system catalogue (`pnpm storybook`), published
under `/storybook/`. Every push to `main` builds both (`docs.yml`) and publishes it to GitHub Pages once
`PAGES_ENABLED` is set.

### One-time setup (maintainer)

1. Create the free npm organisation `kolom-editor`.
2. Give the packages their first version and publish them once by hand, so they
   exist on npm: `pnpm release:version`, commit, then
   `pnpm build && pnpm -r publish --access public`.
3. For each package on npmjs.com: **Settings → Trusted Publisher → GitHub
   Actions**, repository `almamun2b/kolom`, workflow `release.yml`. A new
   entry must be used within two days, or npm lets it expire.
4. On GitHub: **Settings → Actions → General** → allow Actions to create pull
   requests; **Settings → Pages** → source "GitHub Actions";
   **Settings → Secrets and variables → Actions → Variables** →
   `RELEASE_ENABLED=true` (publishes to npm) and `PAGES_ENABLED=true` (publishes the
   documentation site).
5. For dependency updates, install the Renovate app on the repository
   (`renovate.json` is already there).
