# 9. Releases come from the commits

Status: accepted

**Context.** With Changesets a release took a file per change, a second pull request, and checks started by
hand on it. We wanted a merge to `main` to be the whole of it.

**Decision.** semantic-release reads the Conventional Commits and makes the version, the tag and the GitHub
Release. A second job sends the packages to npm by trusted publishing. The two are apart for three reasons:

- semantic-release tags before it publishes. A publish that breaks off is then "released" and never tried
  again. Our job asks the registry what is missing of the last version instead, so running it again finishes it.
- The job that may write to the repository can't publish, and the one that can publish can't write.
- Only a job in the `npm` environment, on `main` or `next`, is trusted by npm.

Until 1.0 a breaking change is a minor. The commits are checked in CI, not only in the git hooks, because a
commit of an unknown kind is a release that silently does not come. Versions stay `0.0.0` in the repository:
nothing is written back to `main`.

**Consequences.** The words of a commit are the release notes, so they are written for users. A new package is
published once by hand. The very first release is made with `pnpm release:first`.
