import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { useKolom } from '../editor/context';
import { Icon } from '../icons';

import type { SlashStore } from './slash-store';

/** The "/" menu. The cursor stays in the text, so keys come to it from the editor. */
export function SlashMenu({ store }: { store: SlashStore }) {
  const { t, part, cx } = useKolom();
  const state = useSyncExternalStore(store.subscribe, store.get, () => null);
  if (!state) return null;
  const { items, command, labelOf } = state.props;
  return createPortal(
    <div role="listbox" aria-label={t('block.insert')} {...part('slash-menu')}>
      {items.length ? null : <p className={cx('kolom-hint', 'kolom-pad')}>{t('block.noMatch')}</p>}
      {items.map((item, i) => (
        // The editor keeps the focus and handles the keys.
        <div
          key={item.id}
          role="option"
          tabIndex={-1}
          aria-selected={i === state.active}
          data-highlighted={i === state.active || undefined}
          className={cx('kolom-option')}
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
          <Icon name={item.icon} />
          {labelOf(item)}
        </div>
      ))}
    </div>,
    state.element,
  );
}
