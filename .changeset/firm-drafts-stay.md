---
'@lipikit/core': minor
'@lipikit/react': minor
---

Autosave tries again after a failed save, says "Not saved" when the browser has no room, and goes on
saving while an old draft waits for a decision. `DraftStore.write` says whether the text was kept.
