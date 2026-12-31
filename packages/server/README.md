# @lipikit/server

Server-side helpers of the [Lipikit](https://github.com/almamun2b/lipikit) editor: an HTML sanitizer
built from the same content rules as the editor, plain text, reading time and helpers for
published pages.

```ts
import { sanitize, htmlToText, readingMinutes } from '@lipikit/server';

// Always sanitize what a browser sends, before you store or show it.
const safe = sanitize(html);
const minutes = readingMinutes(htmlToText(safe));
```

## License

MIT
