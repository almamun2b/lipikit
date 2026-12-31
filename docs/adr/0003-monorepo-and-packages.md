# 3. Monorepo with a headless core

Status: accepted

**Context.** React users want a component, other stacks want something that works
without React, servers want only the sanitizer.

**Decision.** A pnpm + Turborepo monorepo: `core` (headless), `themes`, `react`,
`element`, `server`, the `lipikit` entry package, and one package per heavy
optional feature. One shared version (how: [0009](0009-releases-from-commits.md)).

**Consequences.** Boundaries are enforced by package dependencies and lint. More
packages to publish, automated by the release workflow.
