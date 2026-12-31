# Next.js

| File                   | Does                                                                   |
| ---------------------- | ---------------------------------------------------------------------- |
| `app/page.tsx`         | a server action that cleans and keeps the text, and the published page |
| `app/editor.tsx`       | the editor, a client component: uploads and a tool of its own          |
| `app/cta.ts`           | a block of your own, “call to action”                                  |
| `app/clean.ts`         | the sanitizer, which also allows that block                            |
| `app/uploads/route.ts` | takes a picture after checking its kind and size                       |

The text and the pictures are kept in memory; use your database and storage in their place, and check who is
asking before you store anything.

```bash
pnpm install && pnpm build          # once, from the repository root
pnpm --filter ./examples/next dev
```
