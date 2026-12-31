import { CodeBlock } from '@tiptap/extension-code-block';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

import { lowlight } from '../../highlight/lowlight';
import { findByBlock } from '../../kernel/by-block';

type Coloured = ReturnType<typeof lowlight.highlight>['children'][number];
interface Piece {
  from: number;
  to: number;
  className: string;
}

const PLAIN = 'plaintext';
const languageOf = (node: Node) => String(node.attrs.language ?? PLAIN);

let loaded = false;
let loading: Promise<void> | undefined;
/** A text without code never needs the grammars, and they are a tenth of the whole core. */
const loadGrammars = () =>
  (loading ??= import('../../highlight/grammars').then(
    ({ grammars }) => {
      for (const [name, grammar] of Object.entries(grammars))
        if (!lowlight.registered(name)) lowlight.register(name, grammar);
      loaded = true;
    },
    () => {
      // Without a connection the code stays plain, and the next one asks again.
      loading = undefined;
    },
  ));

function colour(node: Node): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  const walk = (parts: readonly Coloured[], names: readonly string[]) => {
    for (const part of parts) {
      if (part.type === 'element') {
        const own = part.properties.className;
        walk(
          part.children as Coloured[],
          Array.isArray(own) ? [...names, ...own.map(String)] : names,
        );
      } else if (part.type === 'text') {
        const to = at + part.value.length;
        if (names.length) pieces.push({ from: at, to, className: names.join(' ') });
        at = to;
      }
    }
  };
  walk(lowlight.highlight(languageOf(node), node.textContent).children, []);
  return pieces;
}

const codeIn = findByBlock((node) => node.type.name === 'codeBlock' && languageOf(node) !== PLAIN);

/** Colours the code. A block that did not change is not read again. */
function colouring() {
  const key = new PluginKey<DecorationSet>('lipikitCode');
  const known = new WeakMap<Node, Piece[]>();
  const draw = (doc: Node) =>
    DecorationSet.create(
      doc,
      codeIn(doc).flatMap(({ node, pos }) => {
        // A language nobody registered stays plain, as on the published page.
        if (!lowlight.registered(languageOf(node))) return [];
        let pieces = known.get(node);
        if (!pieces) known.set(node, (pieces = colour(node)));
        return pieces.map(({ from, to, className }) =>
          Decoration.inline(pos + 1 + from, pos + 1 + to, { class: className }),
        );
      }),
    );
  const load = (view: EditorView) => {
    if (
      loaded ||
      !codeIn(view.state.doc).some(({ node }) => !lowlight.registered(languageOf(node)))
    )
      return;
    void loadGrammars().then(() => {
      if (loaded && !view.isDestroyed) view.dispatch(view.state.tr.setMeta(key, true));
    });
  };
  return new Plugin<DecorationSet>({
    key,
    state: {
      init: (_, { doc }) => draw(doc),
      apply: (tr, old) => (tr.docChanged || tr.getMeta(key) ? draw(tr.doc) : old),
    },
    props: { decorations: (state) => key.getState(state) },
    view: (view) => {
      load(view);
      return {
        update: (_, before) => {
          if (view.state.doc !== before.doc) load(view);
        },
      };
    },
  });
}

export const LipikitCodeBlock = CodeBlock.extend({
  addProseMirrorPlugins() {
    return [...(this.parent?.() ?? []), colouring()];
  },
}).configure({ defaultLanguage: PLAIN });
