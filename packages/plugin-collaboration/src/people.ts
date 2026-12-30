import type { StatusEntry } from '@lipikit/core';

import type { CollaborationProvider } from './index';

type Connection = 'connected' | 'connecting' | 'disconnected';

/** How many people are drawn before the rest becomes a number. */
const SHOWN = 5;

interface Awareness {
  clientID: number;
  getStates: () => Map<number, { user?: { name?: string; color?: string } }>;
  on: (event: 'change', callback: () => void) => void;
  off: (event: 'change', callback: () => void) => void;
}

/** Providers say it as `{ status: 'connected' }`, `{ connected: true }` or the word itself. */
const readStatus = (state: unknown): Connection | null => {
  const { status = state, connected } = (state ?? {}) as { status?: unknown; connected?: unknown };
  if (typeof connected === 'boolean') return connected ? 'connected' : 'disconnected';
  return status === 'connected' || status === 'connecting' || status === 'disconnected'
    ? status
    : null;
};

/** Who is writing, and whether their changes arrive: `people` in the line under the text. */
export const people = (provider: CollaborationProvider): StatusEntry => ({
  name: 'people',
  mount: (element, { t }) => {
    const awareness = provider.awareness as Awareness | undefined;
    const list = document.createElement('ul');
    list.className = 'lipikit-people';
    list.setAttribute('aria-label', t('collab.here'));
    const connection = document.createElement('span');
    connection.setAttribute('role', 'status');
    connection.className = 'lipikit-connection';
    element.append(connection, list);

    const drawPeople = () => {
      const here = [...(awareness?.getStates() ?? [])]
        .flatMap(([id, { user }]) => (user ? [{ id, ...user }] : []))
        .sort(
          (a, b) => Number(b.id === awareness?.clientID) - Number(a.id === awareness?.clientID),
        );
      const item = (letters: string, name: string, color = '') => {
        const row = document.createElement('li');
        const mark = document.createElement('span');
        mark.ariaHidden = 'true';
        mark.textContent = letters;
        const words = document.createElement('span');
        words.className = 'lipikit-sr-only';
        words.textContent = name;
        row.title = name;
        if (color) row.style.setProperty('--lipikit-person', color);
        row.append(mark, words);
        return row;
      };
      const rest = here.slice(SHOWN);
      list.replaceChildren(
        ...here.slice(0, SHOWN).map(({ id, name = '?', color }) =>
          item(
            // A whole letter, also where it is made of several code points.
            [...new Intl.Segmenter().segment(name)][0]?.segment.toLocaleUpperCase() ?? '?',
            id === awareness?.clientID ? t('collab.you', { name }) : name,
            color,
          ),
        ),
        ...(rest.length
          ? [item(`+${rest.length}`, rest.map(({ name = '?' }) => name).join(', '))]
          : []),
      );
      list.hidden = !here.length;
    };
    const drawConnection = (state: unknown) => {
      const now = readStatus(state);
      if (!now) return;
      connection.dataset.state = now;
      connection.textContent = t(`collab.${now}`);
    };

    drawPeople();
    drawConnection(provider.status);
    awareness?.on('change', drawPeople);
    provider.on?.('status', drawConnection);
    return () => {
      awareness?.off('change', drawPeople);
      provider.off?.('status', drawConnection);
      element.replaceChildren();
    };
  },
});
