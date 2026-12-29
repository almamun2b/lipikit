import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { useLipikit } from '../editor/context';
import { Icon } from '../icons';

import type { SuggestionStore } from './suggestion-store';

/** The `/`, `@` and `:` lists. The cursor stays in the text, so keys come from the editor. */
export function SuggestionMenu({ store }: { store: SuggestionStore }) {
  const { part, cx } = useLipikit();
  const state = useSyncExternalStore(store.subscribe, store.get, () => null);
  if (!state) return null;
  const { items, command, name, emptyText } = state.props;
  if (!items.length && !emptyText) return null;
  return createPortal(
    <div role="listbox" aria-label={name} {...part('suggestion-menu')}>
      {items.length ? null : <p className={cx('lipikit-hint', 'lipikit-pad')}>{emptyText}</p>}
      {items.map((item, i) => (
        // The editor keeps the focus and handles the keys.
        <div
          key={item.id}
          role="option"
          tabIndex={-1}
          aria-selected={i === state.active}
          data-highlighted={i === state.active || undefined}
          className={cx('lipikit-option')}
          ref={(node) => {
            if (i === state.active) node?.scrollIntoView({ block: 'nearest' });
          }}
          onMouseDown={(event) => {
            event.preventDefault();
          }}
          onClick={() => {
            command(item);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') command(item);
          }}
        >
          {item.sample ? <span aria-hidden="true">{item.sample}</span> : null}
          {item.icon ? <Icon name={item.icon} /> : null}
          <span>{item.label}</span>
          {item.detail ? <span className={cx('lipikit-option-detail')}>{item.detail}</span> : null}
        </div>
      ))}
    </div>,
    state.element,
  );
}
