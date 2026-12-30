import type { Node } from '@tiptap/pm/model';

/**
 * Reads each top-level block of a text once. A block that didn't change is the same object, so
 * work done after every key stays as small as the change.
 */
export function byBlock<T>(read: (block: Node) => T) {
  const known = new WeakMap<Node, T>();
  return (block: Node): T => {
    let value = known.get(block);
    if (value === undefined) known.set(block, (value = read(block)));
    return value;
  };
}

/** Where the nodes that `match` says yes to are, from the start of their block. */
export const findByBlock = (match: (node: Node) => boolean) => {
  const read = byBlock((block) => {
    const found: { node: Node; pos: number }[] = [];
    if (match(block)) found.push({ node: block, pos: 0 });
    block.descendants((node, pos) => {
      if (match(node)) found.push({ node, pos: pos + 1 });
    });
    return found;
  });
  return (doc: Node) => {
    const found: { node: Node; pos: number }[] = [];
    doc.forEach((block, offset) => {
      for (const { node, pos } of read(block)) found.push({ node, pos: offset + pos });
    });
    return found;
  };
};
