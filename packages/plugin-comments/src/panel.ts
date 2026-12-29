import type { CommentThread, Translate } from '@lipikit/core';

export interface PanelActions {
  close: () => void;
  show: (id: string) => void;
  reply: (id: string, text: string) => void;
  setResolved: (id: string, resolved: boolean) => void;
  remove: (id: string) => void;
}

export interface PanelState {
  threads: readonly CommentThread[];
  active: string;
  /** Threads whose words are no longer in the text. */
  lost: ReadonlySet<string>;
  showResolved: boolean;
  canWrite: boolean;
}

/**
 * The list of threads beside the text, built with the DOM so every UI can show it. Text is only
 * ever set as text.
 */
export function createPanel(t: Translate, locale: string, actions: PanelActions) {
  let made = 0;
  const element = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
    text?: string,
  ) => {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (label: string, run: () => void, className = 'lipikit-comments-button') => {
    const node = element('button', className, label);
    node.type = 'button';
    node.addEventListener('click', run);
    return node;
  };

  const root = element('aside', 'lipikit-comments');
  root.setAttribute('aria-label', t('comments.title'));
  root.tabIndex = -1;
  // Keys typed here are not the editor's.
  root.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') actions.close();
  });

  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const when = (iso: string) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '' : dates.format(date);
  };

  const card = (thread: CommentThread, state: PanelState) => {
    const item = element('li', 'lipikit-comments-thread');
    item.dataset.thread = thread.id;
    if (thread.id === state.active) item.setAttribute('aria-current', 'true');
    if (thread.resolved) item.dataset.resolved = '';

    item.append(
      state.lost.has(thread.id)
        ? element('p', 'lipikit-comments-lost', t('comments.lost'))
        : button(
            thread.quote,
            () => {
              actions.show(thread.id);
            },
            'lipikit-comments-quote',
          ),
    );
    for (const comment of thread.comments) {
      const entry = element('div', 'lipikit-comments-entry');
      const head = element('p', 'lipikit-comments-head');
      head.append(
        element('strong', '', comment.author),
        element('time', 'lipikit-comments-when', when(comment.createdAt)),
      );
      entry.append(head, element('p', 'lipikit-comments-text', comment.text));
      item.append(entry);
    }

    const tools = element('div', 'lipikit-comments-actions');
    if (state.canWrite && !thread.resolved) {
      made += 1;
      const field = element('textarea', 'lipikit-comments-field');
      field.id = `lipikit-reply-${made}`;
      field.rows = 1;
      field.placeholder = t('comments.reply');
      field.setAttribute('aria-label', t('comments.reply'));
      const send = () => {
        const text = field.value.trim();
        if (!text) return;
        field.value = '';
        actions.reply(thread.id, text);
      };
      field.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
          event.preventDefault();
          send();
        }
      });
      item.append(field);
      tools.append(button(t('comments.send'), send));
    }
    if (state.canWrite)
      tools.append(
        button(t(thread.resolved ? 'comments.reopen' : 'comments.resolve'), () => {
          actions.setResolved(thread.id, !thread.resolved);
        }),
        button(t('comments.delete'), () => {
          actions.remove(thread.id);
        }),
      );
    item.append(tools);
    return item;
  };

  return {
    element: root,
    render(state: PanelState) {
      // What is being typed, and where, survives the redraw.
      const drafts = new Map(
        [...root.querySelectorAll('textarea')].map((field) => [
          field.closest('li')!.dataset.thread,
          { value: field.value, focused: field === document.activeElement },
        ]),
      );
      const head = element('header', 'lipikit-comments-header');
      const close = button('×', actions.close);
      close.setAttribute('aria-label', t('comments.close'));
      head.append(element('h2', 'lipikit-comments-title', t('comments.title')), close);

      const shown = state.threads.filter((thread) => state.showResolved || !thread.resolved);
      const list = element('ul', 'lipikit-comments-list');
      list.append(...shown.map((thread) => card(thread, state)));
      root.replaceChildren(
        head,
        shown.length ? list : element('p', 'lipikit-comments-none', t('comments.none')),
      );
      for (const field of root.querySelectorAll('textarea')) {
        const draft = drafts.get(field.closest('li')!.dataset.thread);
        if (!draft) continue;
        field.value = draft.value;
        if (draft.focused) field.focus();
      }
    },
  };
}
