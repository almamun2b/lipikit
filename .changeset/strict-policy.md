---
'@lipikit/core': patch
'@lipikit/react': patch
'@lipikit/themes': patch
---

On a site whose Content Security Policy forbids inline styles, a stored text keeps its alignment, cell colours and list styles when it is opened. They were lost, and the next save made that final.

TipTap no longer adds a `<style>` of its own to the page. Everything it held is in `behaviour.css`, which `styles.css` includes, so the cursor beside a block can also be seen in dark mode.
