# 3. Monorepo with a headless core

Status: accepted

**Context.** React users want a component, other stacks want something that works
without React, servers want only the sanitizer.

**Decision.** A pnpm + Turborepo monorepo: `core` (headless), `themes`, `react`,
`element`, `server`, the `lipikit` entry package, and one package per heavy
optional feature. One shared version through Changesets `fixed`.

**Consequences.** Boundaries are enforced by package dependencies and lint. More
packages to publish, automated by the release workflow.
