import { useEffect, useId, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { useLipikit } from '../editor/context';
import { Icon } from '../icons';

import type { SuggestionStore } from './suggestion-store';

export function SuggestionMenu({ store }: { store: SuggestionStore }) {
  const { editor, part, cx } = useLipikit();
  const state = useSyncExternalStore(store.subscribe, store.get, () => null);
  const id = useId();
  const text = editor.view.dom;
  const listed = Boolean(state?.props.items.length);
  const active = state && listed ? `${id}-${state.active}` : null;
  // The focus stays in the text, so the text says which row is meant.
  useEffect(() => {
    if (!listed) return;
    text.setAttribute('aria-autocomplete', 'list');
    text.setAttribute('aria-controls', id);
    return () => {
      for (const name of ['aria-autocomplete', 'aria-controls', 'aria-activedescendant'])
        text.removeAttribute(name);
    };
  }, [text, listed, id]);
  useEffect(() => {
    if (active) text.setAttribute('aria-activedescendant', active);
  }, [text, active]);
  if (!state) return null;
  const { items, command, name, emptyText } = state.props;
  if (!items.length)
    return emptyText
      ? createPortal(
          <div role="status" {...part('suggestion-menu')}>
            <p className={cx('lipikit-hint', 'lipikit-pad')}>{emptyText}</p>
          </div>,
          state.element,
        )
      : null;
  return createPortal(
    <div role="listbox" id={id} aria-label={name} {...part('suggestion-menu')}>
      {items.map((item, i) => (
        // The editor keeps the focus and handles the keys.
        <div
          key={item.id}
          id={`${id}-${i}`}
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
