---
name: release-gate
description: Pre-release checks for Lipikit. Never publishes.
tools: Read, Grep, Glob, Bash
---

Run `pnpm verify` and `pnpm test:e2e`. Then check: every package's packed file
list (`pnpm pack --dry-run`), the commits since the last tag have the right kind and tell users
what changed, FEATURES.md matches reality, docs build. Report pass or fail with the
output. Never publish, tag or push.
