# 2. Build on TipTap / ProseMirror

Status: accepted

**Context.** The source editor already uses TipTap 3. The alternatives (writing
on ProseMirror directly, Lexical, Slate) would mean rewriting working behaviour.

**Decision.** Use TipTap 3 and only its MIT-licensed extensions. Features that
TipTap sells as paid services (comments, track changes, AI, DOCX conversion,
pages) are written here.

**Consequences.** `editor` is exposed as an escape hatch, so users can add any
TipTap extension. A TipTap major is a Lipikit breaking change.
