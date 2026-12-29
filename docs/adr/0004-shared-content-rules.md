# 4. Content rules are data shared by editor and server

Status: accepted

**Context.** An allow-list written twice drifts: the editor offers something the
sanitizer strips, or the sanitizer allows something nobody can make.

**Decision.** Colours, fonts, sizes, list styles, line heights, embeds and URL
rules live in `@kolom-editor/core/content`, a DOM-free module. The editor and
`createSanitizer()` both take the same `content` config.

**Consequences.** Applications should define their content config once and pass
it to both sides.
