# 7. Stored HTML is a contract

Status: accepted

**Context.** The HTML that sites save outlives every version of the editor. A renamed class breaks
pages that nobody will open in the editor again.

**Decision.** The shapes listed under "Stored HTML contract" in ARCHITECTURE.md stay readable. What
the editor writes, the sanitizer allows, and `contract.test.ts` sends it around. Old shapes may be
read and turned into the new one, never dropped in silence. Marks that belong to writing (tracked
changes, comments) are stored too, and `publishable` takes them out for readers.

**Consequences.** Changing a shape is a breaking change with a migration note. Bookkeeping of the
editor (a waiting upload, a selection) never reaches the stored text.
