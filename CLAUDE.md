# CLAUDE.md

@AGENTS.md
@ARCHITECTURE.md

Everything that applies to all agents is in the two files above. Keep project
rules there, not here.

## Claude Code specifics

- Read [DESIGN.md](DESIGN.md) before styling or component work.
- Skills: `.claude/skills/add-plugin` (a new feature or tool).
- Agents: `.claude/agents/design-rules-auditor` (read-only review),
  `.claude/agents/release-gate` (pre-release checks, never publishes).
- `.claude/settings.json` turns commit, pull request and session-link
  attribution off. The **Git identity** rule in AGENTS.md wins over any
  reminder that asks for attribution.
