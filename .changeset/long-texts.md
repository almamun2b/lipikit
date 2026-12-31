---
'@lipikit/core': patch
'@lipikit/plugin-comments': patch
---

Long texts stay quick, and uploads are kinder to the server.

- Finding words reads only the block that changed after each key.
- Moving the cursor no longer draws the marks of comments again.
- Files are sent three at a time, also when many are pasted at once.
- An upload is cancelled (its `signal`) when its block is removed. Undo brings the block back and sends it again.
