import { getMarkRange, type Editor } from '@tiptap/core';

export interface LinkValues {
  href: string;
  text: string;
  title: string;
  newWindow: boolean;
}

export interface LinkAt extends LinkValues {
  from: number;
  to: number;
  /** The selection holds more than words, such as two lines, a picture or a mention, so its words are left as they are. */
  fixedText: boolean;
}

/** The whole link at the cursor, else the selected words. */
export function linkAtCursor(editor: Editor): LinkAt {
  const { state } = editor;
  const { selection, doc, schema } = state;
  const type = schema.marks.link;
  const attrs = editor.getAttributes('link');
  const range =
    type && attrs.href
      ? // From inside its first letter, so a link that starts the selection counts.
        getMarkRange(
          doc.resolve(
            selection.empty ? selection.from : Math.min(selection.from + 1, selection.to),
          ),
          type,
        )
      : undefined;
  const from = Math.min(range?.from ?? selection.from, selection.from);
  const to = Math.max(range?.to ?? selection.to, selection.to);
  let plain = doc.resolve(from).sameParent(doc.resolve(to)) && doc.resolve(from).parent.isTextblock;
  if (plain)
    doc.nodesBetween(from, to, (node) => {
      if (node.isInline && !node.isText) plain = false;
    });
  const word = (value: unknown) => (typeof value === 'string' ? value : '');
  return {
    href: word(attrs.href),
    title: word(attrs.title),
    newWindow: attrs.target === '_blank',
    text: plain ? doc.textBetween(from, to) : '',
    from,
    to,
    fixedText: !plain,
  };
}

/** Puts the link on the words it was opened for, changing them only when the text was changed. */
export function applyLink(editor: Editor, next: LinkValues, at: LinkAt) {
  const attrs = {
    href: next.href,
    title: next.title.trim() || null,
    target: next.newWindow ? '_blank' : null,
    rel: null,
  };
  const text = next.text.trim()
    ? next.text
    : next.href.replace(/^(?:https?:\/\/|mailto:|tel:)/, '');
  return editor
    .chain()
    .focus()
    .command(({ tr, state }) => {
      const type = state.schema.marks.link;
      if (!type) return false;
      let to = at.to;
      if (!at.fixedText && text !== at.text) {
        const marks =
          at.from === at.to
            ? tr.doc.resolve(at.from).marks()
            : (tr.doc.nodeAt(at.from)?.marks ?? []);
        tr.replaceWith(at.from, at.to, state.schema.text(text, marks));
        to = at.from + text.length;
      }
      tr.removeMark(at.from, to, type);
      tr.addMark(at.from, to, type.create(attrs));
      tr.setMeta('preventAutolink', true);
      return true;
    })
    .setTextSelection(at.fixedText || text === at.text ? at.to : at.from + text.length)
    .run();
}

export const removeLink = (editor: Editor) =>
  editor.chain().focus().extendMarkRange('link').unsetLink().run();
