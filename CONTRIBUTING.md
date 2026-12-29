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

## Changesets

A change that users can notice needs `pnpm changeset`. All packages are
versioned together.

## Branches

Trunk-based. Until `0.1.0` the maintainer commits to `main`; after that `main`
is protected and changes arrive by pull request with green checks.

## Releases

`release.yml` opens a "Version Packages" pull request from the pending
changesets. Merging it publishes to npm with provenance. Publishing is off until
the repository variable `RELEASE_ENABLED` is `true`.

### One-time setup (maintainer)

1. Create the free npm organisation `kolom-editor`.
2. Publish each package once by hand, so it exists on npm:
   `pnpm build && pnpm -r publish --access public`.
3. For each package on npmjs.com: **Settings → Trusted Publisher → GitHub
   Actions**, repository `almamun2b/kolom`, workflow `release.yml`.
4. On GitHub: **Settings → Actions → General** → allow Actions to create pull
   requests; **Settings → Pages** → source "GitHub Actions";
   **Settings → Secrets and variables → Actions → Variables** →
   `RELEASE_ENABLED=true`.
