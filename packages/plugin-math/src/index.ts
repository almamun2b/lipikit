import { definePlugin, type LipikitPlugin, type ToolContext } from '@lipikit/core';
import { BlockMath, InlineMath } from '@tiptap/extension-mathematics';
import { NodeSelection } from '@tiptap/pm/state';
import katex, { type KatexOptions } from 'katex';

import { messages } from './messages';
import { SAFE } from './render';

export { renderMath } from './render';

export interface MathOptions {
  /** Passed to KaTeX, for your macros and the like. */
  katex?: KatexOptions;
}

type Kind = 'inlineMath' | 'blockMath';

function selected({ editor }: ToolContext, kind: Kind) {
  const { selection } = editor.state;
  return selection instanceof NodeSelection && selection.node.type.name === kind
    ? { latex: String(selection.node.attrs.latex), pos: selection.from }
    : null;
}

/**
 * Formulas written in LaTeX and drawn by KaTeX: `plugins={[math()]}`. Import
 * `katex/dist/katex.min.css` on pages that show them.
 */
export function math(options: MathOptions = {}): LipikitPlugin {
  const settings: KatexOptions = { ...SAFE, ...options.katex };

  const open = (context: ToolContext, kind: Kind, old = selected(context, kind)) => {
    const { editor, t, ui } = context;
    const { from, to } = editor.state.selection;
    const title = old ? 'math.change' : 'math.add';
    ui.openDialog('form', {
      title,
      submitLabel: title,
      fields: [
        {
          name: 'latex',
          label: 'math.latex',
          hint: 'math.hint',
          multiline: true,
          code: true,
          value: old?.latex ?? editor.state.doc.textBetween(from, to, ' '),
        },
      ],
      validate: ({ latex = '' }) => {
        if (!latex.trim()) return t('math.empty');
        try {
          katex.renderToString(latex, { ...settings, throwOnError: true });
          return null;
        } catch (error) {
          return (error as Error).message.replace(/^KaTeX parse error: /, '');
        }
      },
      onSubmit: ({ latex = '' }) => {
        const attrs = { latex: latex.trim() };
        const chain = editor.chain().focus();
        if (!old) chain.insertContent({ type: kind, attrs }).run();
        else if (kind === 'inlineMath') chain.updateInlineMath({ ...attrs, pos: old.pos }).run();
        else chain.updateBlockMath({ ...attrs, pos: old.pos }).run();
      },
    });
  };

  const tool = (id: string, kind: Kind, label: string) => ({
    id,
    label,
    icon: id,
    group: 'insert',
    section: 'insert' as const,
    inMenu: true,
    isActive: (context: ToolContext) => selected(context, kind) !== null,
    run: (context: ToolContext) => {
      open(context, kind);
    },
  });

  return definePlugin({
    name: 'math',
    key: JSON.stringify(options.katex ?? {}),
    messages,
    extensions: ({ context }) => {
      // The extensions report a click with no editor, so each kind remembers its own.
      const withClick = (extension: typeof InlineMath | typeof BlockMath, kind: Kind) => {
        let owner: ToolContext | undefined;
        return extension
          .extend({
            onBeforeCreate() {
              owner = context(this.editor);
            },
          })
          .configure({
            katexOptions: { ...settings, displayMode: kind === 'blockMath' },
            onClick: (node, pos) => {
              if (owner?.editor.isEditable)
                open(owner, kind, { latex: String(node.attrs.latex), pos });
            },
          });
      };
      return [withClick(InlineMath, 'inlineMath'), withClick(BlockMath, 'blockMath')];
    },
    tools: [
      tool('math', 'inlineMath', 'math.inline'),
      tool('mathBlock', 'blockMath', 'math.block'),
    ],
    blocks: [
      {
        id: 'mathBlock',
        label: 'math.block',
        keywords: 'math formula equation latex katex',
        icon: 'mathBlock',
        run: (context, range) => {
          if (range) context.editor.chain().focus().deleteRange(range).run();
          open(context, 'blockMath', null);
        },
      },
    ],
  });
}
