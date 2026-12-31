import type { Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { NodeSelection } from '@tiptap/pm/state';

export interface PathStep {
  /** The node type, such as `bulletList`. */
  type: string;
  /** A message key. A plugin names its own nodes with `node.<type>`; without it, show `type`. */
  label: string;
  /** Where the node starts: `editor.commands.setNodeSelection(pos)` selects it. */
  pos: number;
}

const LABELS: Readonly<Record<string, string>> = {
  paragraph: 'block.paragraph',
  lede: 'block.lede',
  blockquote: 'block.quote',
  callout: 'block.callout',
  codeBlock: 'block.codeBlock',
  horizontalRule: 'block.divider',
  bulletList: 'block.bulletList',
  orderedList: 'block.orderedList',
  taskList: 'block.taskList',
  table: 'block.table',
  listItem: 'node.listItem',
  taskItem: 'node.listItem',
  tableRow: 'node.row',
  tableCell: 'node.cell',
  tableHeader: 'node.headerCell',
  mediaImage: 'media.image',
  mediaVideo: 'media.video',
  videoEmbed: 'media.video',
  audioFile: 'media.audio',
  details: 'block.details',
  toc: 'block.toc',
  footnote: 'tool.footnote',
  anchor: 'tool.anchor',
};

export const labelKey = (type: string) => LABELS[type] ?? `node.${type}`;

const labelOf = (node: Node) =>
  node.type.name === 'heading'
    ? `block.heading${node.attrs.level as number}`
    : labelKey(node.type.name);

/** The blocks around the cursor, from the outermost in. */
export function elementPath(editor: Editor): PathStep[] {
  const { selection } = editor.state;
  const { $from } = selection;
  const step = (node: Node, pos: number) => ({ type: node.type.name, label: labelOf(node), pos });
  const path: PathStep[] = [];
  for (let depth = 1; depth <= $from.depth; depth += 1)
    path.push(step($from.node(depth), $from.before(depth)));
  if (selection instanceof NodeSelection) path.push(step(selection.node, selection.from));
  return path;
}
