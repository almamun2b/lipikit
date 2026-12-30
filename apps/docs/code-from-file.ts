import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

interface MarkdownNode {
  type: string;
  meta?: string | null;
  value?: string;
  children?: MarkdownNode[];
}

const EXAMPLES = new URL('../../examples/', import.meta.url);

/**
 * Fills a code block that has `file=…` with that file of `examples/`. The guides then show code
 * that is type-checked and tested, and can't fall behind it.
 */
export function codeFromFile() {
  const fill = (node: MarkdownNode) => {
    const file = node.type === 'code' ? /(?:^|\s)file=(\S+)/.exec(node.meta ?? '')?.[1] : undefined;
    if (file) node.value = readFileSync(fileURLToPath(new URL(file, EXAMPLES)), 'utf8').trimEnd();
    node.children?.forEach(fill);
  };
  return fill;
}
