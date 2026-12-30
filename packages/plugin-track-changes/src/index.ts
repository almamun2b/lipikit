import { definePlugin, type LipikitPlugin, type Tool, type ToolContext } from '@lipikit/core';
import { Extension, type Editor } from '@tiptap/core';
import { Plugin, TextSelection } from '@tiptap/pm/state';

import { changesOf, resolve, type Change } from './changes';
import { Deletion, FormatChange, Insertion } from './marks';
import { track, trackKey, type Author } from './track';

export { acceptedDoc, originalDoc, changesOf, type Change } from './changes';

export interface TrackChangesOptions {
  /** Who is writing. */
  user?: Author;
  /** Whether changes are tracked when the editor opens. */
  enabled?: boolean;
  /** `false` for people who may suggest but not accept or reject. */
  canResolve?: boolean;
}

const MESSAGES = {
  en: {
    'track.mode': 'Suggest changes',
    'track.next': 'Next change',
    'track.accept': 'Accept change',
    'track.reject': 'Reject change',
    'track.acceptAll': 'Accept all changes',
    'track.rejectAll': 'Reject all changes',
    'track.insertion': 'Added by {author} · {date}',
    'track.deletion': 'Removed by {author} · {date}',
    'track.formatChange': 'Formatting changed by {author} · {date}',
    'track.none': 'There are no changes.',
    'track.anonymous': 'Someone',
  },
  bn: {
    'track.mode': 'পরিবর্তন প্রস্তাব মোড',
    'track.next': 'পরের পরিবর্তন',
    'track.accept': 'পরিবর্তন গ্রহণ',
    'track.reject': 'পরিবর্তন বাতিল',
    'track.acceptAll': 'সব পরিবর্তন গ্রহণ',
    'track.rejectAll': 'সব পরিবর্তন বাতিল',
    'track.insertion': '{author} যোগ করেছেন · {date}',
    'track.deletion': '{author} মুছেছেন · {date}',
    'track.formatChange': '{author} ফরম্যাট বদলেছেন · {date}',
    'track.none': 'কোনো পরিবর্তন নেই।',
    'track.anonymous': 'কেউ একজন',
  },
};

/** The change the cursor is in or beside. */
function here(editor: Editor): Change[] {
  const { from, to } = editor.state.selection;
  return changesOf(editor.state.doc).filter(({ ranges }) =>
    ranges.some((range) => range.from <= to && range.to >= from),
  );
}

/** Changes are kept beside the text until someone accepts them: `plugins={[trackChanges({ user })]}`. */
export function trackChanges({
  user,
  enabled = false,
  canResolve = true,
}: TrackChangesOptions = {}): LipikitPlugin {
  const modes = new WeakMap<Editor, boolean>();
  const tracking = (editor: Editor) => modes.get(editor) ?? enabled;

  const show = (editor: Editor) => {
    editor.view.dom.toggleAttribute('data-suggesting', tracking(editor));
  };

  const next = ({ editor, ui, t, locale }: ToolContext) => {
    const changes = changesOf(editor.state.doc);
    const after = changes.find(({ ranges }) => ranges[0]!.from >= editor.state.selection.to);
    const change = after ?? changes[0];
    if (!change) {
      ui.notify(t('track.none'), 'info');
      return;
    }
    const { from } = change.ranges[0]!;
    const { to } = change.ranges.at(-1)!;
    const { doc, tr } = editor.state;
    editor.view.dispatch(tr.setSelection(TextSelection.create(doc, from, to)).scrollIntoView());
    editor.view.focus();
    const date = new Date(change.date);
    ui.notify(
      t(`track.${change.type}`, {
        author: change.author || t('track.anonymous'),
        date: Number.isNaN(date.getTime())
          ? ''
          : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
              date,
            ),
      }),
      'info',
    );
  };

  const settle = (editor: Editor, changes: Change[], accept: boolean) => {
    editor.view.dispatch(resolve(editor.state, changes, accept));
    editor.view.focus();
  };

  const resolving = (id: string, label: string, accept: boolean, all: boolean): Tool => ({
    id,
    label,
    icon: accept ? (all ? 'acceptAll' : 'acceptChange') : 'rejectChange',
    section: 'tools',
    inMenu: true,
    isDisabled: ({ editor }) =>
      !editor.isEditable || !(all ? changesOf(editor.state.doc) : here(editor)).length,
    run: ({ editor }) => {
      settle(editor, all ? changesOf(editor.state.doc) : here(editor), accept);
    },
  });

  return definePlugin({
    name: 'trackChanges',
    key: JSON.stringify([user?.name, enabled, canResolve]),
    messages: MESSAGES,
    extensions: () => [
      Insertion,
      Deletion,
      FormatChange,
      Extension.create({
        name: 'changeTracking',
        onCreate() {
          show(this.editor);
        },
        addProseMirrorPlugins() {
          const { editor } = this;
          return [
            new Plugin({
              key: trackKey,
              appendTransaction: (transactions, before, after) =>
                tracking(editor)
                  ? track(transactions, before, after, { name: user?.name ?? '' })
                  : null,
            }),
          ];
        },
      }),
    ],
    tools: [
      {
        id: 'suggesting',
        label: 'track.mode',
        icon: 'suggesting',
        section: 'tools',
        inMenu: true,
        shortcut: 'Mod+Alt+E',
        isDisabled: ({ editor }) => !editor.isEditable,
        isActive: ({ editor }) => tracking(editor),
        run: ({ editor }) => {
          modes.set(editor, !tracking(editor));
          show(editor);
          editor.view.dispatch(editor.state.tr.setMeta(trackKey, true));
          editor.view.focus();
        },
      },
      {
        id: 'nextChange',
        label: 'track.next',
        icon: 'nextChange',
        section: 'tools',
        inMenu: true,
        run: next,
      },
      ...(canResolve
        ? [
            resolving('acceptChange', 'track.accept', true, false),
            resolving('rejectChange', 'track.reject', false, false),
            resolving('acceptAllChanges', 'track.acceptAll', true, true),
            resolving('rejectAllChanges', 'track.rejectAll', false, true),
          ]
        : []),
    ],
  });
}
