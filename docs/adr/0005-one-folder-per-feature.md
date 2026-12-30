# 5. One folder per feature

Status: accepted

**Context.** Files sorted by kind (all commands, all tests) make one feature live in many places, and
files that gather "the rest" grow until nobody finds anything in them.

**Decision.** In `core/src/plugins` and `react/src`, a folder is a feature or a part of the screen.
Inside, a file is named by what it does: `tools.ts` for the buttons, `commands.ts` for what they
call, `nodes.ts` for what the document holds, `index.ts` only to put them together. A test stands
beside the file it tests. What is no feature has its own folder: `kernel` runs plugins, `storage`
keeps drafts and preferences, `content` holds the rules shared with the server. Every plugin package
keeps its words in `messages.ts`, and the editor's CSS has one file per part of the screen.

**Consequences.** Moving a file never changes the public API: only `index.ts` is public, and
`etc/*.api.md` shows when it changed. A new feature that needs more than one folder is a sign that a
boundary is missing.
