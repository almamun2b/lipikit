# 6. Built-in features use the public plugin API

Status: accepted

**Context.** An editor whose own features take a shorter way gets a plugin API that is never quite
enough for others.

**Decision.** Every built-in feature is a `definePlugin` with extensions, tools, blocks and messages.
A tool is data and functions of a `ToolContext`; it names its icon, label, dialog or panel by key and
never draws. A later plugin with the same tool or block id replaces the earlier one.

**Consequences.** What we can build, a site can build. A need of ours that the API can't meet
changes the API, not the kernel around one feature. Tools can be drawn by any UI.
