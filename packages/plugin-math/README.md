# @lipikit/plugin-math

Math formulas in LaTeX for the [Lipikit](https://github.com/almamun2b/lipikit) rich text editor,
drawn by [KaTeX](https://katex.org).

> **In development:** not published to npm yet.

```bash
npm install @lipikit/plugin-math katex@^0.18.2
```

Use KaTeX 0.18: older ones have a known security advisory, and the TipTap extension underneath does
not yet accept a newer one.

```tsx
import { math } from '@lipikit/plugin-math';
import { LipikitEditor } from '@lipikit/react';
import 'katex/dist/katex.min.css';

const plugins = [math()];

<LipikitEditor plugins={plugins} />;
```

On the page that shows the text:

```ts
import { renderMath } from '@lipikit/plugin-math/render';

const html = renderMath(sanitize(stored));
```

## License

MIT
