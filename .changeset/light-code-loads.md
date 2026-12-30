---
'@lipikit/core': minor
'@lipikit/react': minor
'@lipikit/element': minor
---

The code grammars are fetched when a text first has coloured code, which makes the first download
about 14 kB smaller. `lowlight` from `@lipikit/core` is empty until then; the one from
`@lipikit/core/highlight` has every grammar from the start.
