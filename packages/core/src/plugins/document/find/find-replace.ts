import { Extension, type Editor } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

import { byBlock } from '../../../kernel/by-block';

export interface FindQuery {
  text: string;
  matchCase: boolean;
  wholeWord: boolean;
}

export interface Match {
  from: number;
  to: number;
}

export interface Found {
  query: FindQuery;
  matches: Match[];
  /** The match the buttons act on. */
  current: number;
}

const EMPTY: Found = {
  query: { text: '', matchCase: false, wholeWord: false },
  matches: [],
  current: 0,
};
interface Search {
  found: Found;
  decorations: DecorationSet;
}

const key = new PluginKey<Search>('findReplace');

/** How a query is looked for in one top-level block; each block is read once for each query. */
const readers = new WeakMap<FindQuery, (block: Node) => Match[]>();

function readerOf(query: FindQuery) {
  const known = readers.get(query);
  if (known) return known;
  const words = query.text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
  // `\b` knows only Latin letters, so the edges are checked by hand.
  const pattern = new RegExp(
    query.wholeWord ? `(?<![\\p{L}\\p{N}\\p{M}_])${words}(?![\\p{L}\\p{N}\\p{M}_])` : words,
    query.matchCase ? 'gu' : 'giu',
  );
  const reader = byBlock((block) => {
    const matches: Match[] = [];
    const look = (node: Node, start: number) => {
      // One character stands for each thing that isn't text, so places in the string are places in the block.
      const text = node.textBetween(0, node.content.size, undefined, '\ufffc');
      for (const match of text.matchAll(pattern))
        matches.push({ from: start + match.index, to: start + match.index + match[0].length });
    };
    if (block.isTextblock) look(block, 1);
    else
      block.descendants((node, pos) => {
        if (node.isTextblock) look(node, pos + 2);
        return !node.isTextblock;
      });
    return matches;
  });
  readers.set(query, reader);
  return reader;
}

/** Every place the words are in, also where bold or a link begins inside them. */
export function findMatches(doc: Node, query: FindQuery): Match[] {
  if (!query.text) return [];
  const read = readerOf(query);
  const matches: Match[] = [];
  doc.forEach((block, offset) => {
    for (const { from, to } of read(block)) matches.push({ from: offset + from, to: offset + to });
  });
  return matches;
}

const drawn = (doc: Node, { matches, current }: Found) =>
  DecorationSet.create(
    doc,
    matches.map(({ from, to }, i) =>
      Decoration.inline(from, to, {
        class: i === current ? 'lipikit-found lipikit-found-current' : 'lipikit-found',
      }),
    ),
  );

/** The search after a change of the text. When only places moved, what is drawn moves along. */
function searchAgain(tr: Transaction, { found, decorations }: Search): Search {
  const matches = findMatches(tr.doc, found.query);
  const current = Math.min(found.current, Math.max(0, matches.length - 1));
  const next = { ...found, matches, current };
  const moved =
    current === found.current &&
    matches.length === found.matches.length &&
    matches.every(({ from, to }, i) => {
      const old = found.matches[i]!;
      return tr.mapping.map(old.from, 1) === from && tr.mapping.map(old.to, -1) === to;
    });
  return {
    found: next,
    decorations: moved ? decorations.map(tr.mapping, tr.doc) : drawn(tr.doc, next),
  };
}

export const foundIn = (state: EditorState): Found => key.getState(state)?.found ?? EMPTY;

const send = (editor: Editor, change: Partial<Found>) => {
  const { state, view } = editor;
  view.dispatch(
    state.tr.setMeta(key, { ...foundIn(state), ...change }).setMeta('addToHistory', false),
  );
};

const showCurrent = (editor: Editor) => {
  editor.view.dom.querySelector('.lipikit-found-current')?.scrollIntoView({ block: 'nearest' });
};

/** Looks for the words and starts at the first match after the cursor. */
export function find(editor: Editor, query: FindQuery) {
  const { doc, selection } = editor.state;
  const matches = findMatches(doc, query);
  const next = matches.findIndex((match) => match.from >= selection.from);
  send(editor, { query, matches, current: Math.max(0, next) });
  showCurrent(editor);
}

export function stepMatch(editor: Editor, by: 1 | -1) {
  const { matches, current } = foundIn(editor.state);
  if (!matches.length) return;
  send(editor, { current: (current + by + matches.length) % matches.length });
  showCurrent(editor);
}

/** Replaces the current match, or all of them as one step to undo. */
export function replaceMatches(editor: Editor, text: string, all = false) {
  if (!editor.isEditable) return 0;
  const { state, view } = editor;
  const { matches, current, query } = foundIn(state);
  const one = matches[current];
  const list = all ? matches : one ? [one] : [];
  if (!list.length) return 0;
  const { tr } = state;
  for (const { from, to } of [...list].reverse()) tr.insertText(text, from, to);
  const after = findMatches(tr.doc, query);
  // Go on after the new words, which may hold the old ones.
  const passed = (one?.from ?? 0) + text.length;
  const next = after.findIndex((match) => match.from >= passed);
  tr.setMeta(key, { query, matches: after, current: Math.max(0, next) });
  // Never one step with what was typed just before.
  view.dispatch(closeHistory(tr));
  showCurrent(editor);
  return list.length;
}

/** Ends the search, with the last match selected so work goes on there. */
export function closeFind(editor: Editor) {
  const { matches, current } = foundIn(editor.state);
  const match = matches[current];
  send(editor, EMPTY);
  if (match) editor.chain().setTextSelection(match).focus().run();
  else editor.commands.focus();
}

export const FindReplace = Extension.create({
  name: 'findReplace',
  addProseMirrorPlugins: () => [
    new Plugin<Search>({
      key,
      state: {
        init: () => ({ found: EMPTY, decorations: DecorationSet.empty }),
        apply: (tr, value) => {
          const next = tr.getMeta(key) as Found | undefined;
          if (next) return { found: next, decorations: drawn(tr.doc, next) };
          if (!tr.docChanged || !value.found.query.text) return value;
          return searchAgain(tr, value);
        },
      },
      props: { decorations: (state) => key.getState(state)?.decorations },
    }),
  ],
});
