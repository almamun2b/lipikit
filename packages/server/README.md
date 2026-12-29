# @kolom-editor/server

Server-side helpers of the [Kolom](https://github.com/almamun2b/kolom) editor: an HTML sanitizer
built from the same content rules as the editor, plain text, reading time and helpers for
published pages.

> **In development:** not published to npm yet. See the
> [feature status](https://github.com/almamun2b/kolom/blob/main/FEATURES.md).

```ts
import { sanitize, htmlToText, readingMinutes } from '@kolom-editor/server';

// Always sanitize what a browser sends, before you store or show it.
const safe = sanitize(html);
const minutes = readingMinutes(htmlToText(safe));
```

## License

MIT
