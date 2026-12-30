---
'@lipikit/core': patch
'@lipikit/element': patch
---

- `<lipikit-editor>` no longer lets the browser's own `input` and `change` events out when a listener was
  added before the element was defined, as in Angular with the script from a CDN. The app read
  `undefined` from them.
- A YouTube address keeps the time it starts at (`?t=90`, `?start=90`, `?t=1h2m3s`).
