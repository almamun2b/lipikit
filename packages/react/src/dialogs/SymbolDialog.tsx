import {
  codeOf,
  loadSymbols,
  recentSymbols,
  rememberSymbol,
  searchSymbols,
  type SymbolGroup,
  type SymbolItem,
  type SymbolKind,
} from '@lipikit/core';
import { useEffect, useState } from 'react';

import { useLipikit } from '../editor/context';
import { moveWithArrows } from '../ui/arrow-keys';
import { Dialog } from '../ui/dialog';
import { Field } from '../ui/field';
import { isEnter } from '../ui/keys';
import { afterClose } from '../ui/popover';

/** Special characters or emoji, by group or by search; the chosen one goes at the cursor. */
export function SymbolDialog({ kind, onClose }: { kind: SymbolKind; onClose: () => void }) {
  const { kit, editor, t, cx } = useLipikit();
  const { storage } = kit.adapters;
  const [groups, setGroups] = useState<SymbolGroup[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [recent] = useState(() => recentSymbols(storage, kind));
  const [group, setGroup] = useState<string | null>(null);
  const [at, setAt] = useState('');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState<SymbolItem | null>(null);
  useEffect(() => {
    let gone = false;
    loadSymbols[kind]().then(
      (next) => {
        if (!gone) setGroups(next);
      },
      () => {
        if (!gone) setFailed(true);
      },
    );
    return () => {
      gone = true;
    };
  }, [kind]);

  const searching = query.trim() !== '';
  const used = groups
    ? recent.flatMap(
        (char) => groups.flatMap(({ items }) => items).find((item) => item.char === char) ?? [],
      )
    : [];
  const lists = [
    ...(used.length ? [{ name: t('symbols.recent'), items: used }] : []),
    ...(groups ?? []),
  ];
  const open = lists.find(({ name }) => name === group) ?? lists[0];
  const items = !groups ? [] : searching ? searchSymbols(groups, query) : (open?.items ?? []);
  // One stop for Tab; the arrows walk from there.
  const current = items.some(({ char }) => char === at) ? at : items[0]?.char;
  const pick = (char: string) => {
    rememberSymbol(storage, kind, char);
    onClose();
    afterClose(() => {
      editor.chain().focus().insertContent({ type: 'text', text: char }).run();
    });
  };
  const title = t(kind === 'emoji' ? 'tool.emoji' : 'tool.characters');

  return (
    <Dialog title={title} size="md" onClose={onClose}>
      <div className={cx('lipikit-form')}>
        <Field
          label={t(`symbols.search.${kind}`)}
          hideLabel
          placeholder={t(`symbols.example.${kind}`)}
          data-autofocus=""
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          onKeyDown={(event) => {
            if (!isEnter(event)) return;
            event.preventDefault();
            const first = items[0];
            if (first) pick(first.char);
          }}
        />
        {groups ? (
          <div role="group" aria-label={t('symbols.kinds')} className={cx('lipikit-chips')}>
            {lists.map(({ name }) => (
              <button
                key={name}
                type="button"
                className={cx('lipikit-chip')}
                aria-pressed={!searching && name === open?.name}
                onClick={() => {
                  setQuery('');
                  setGroup(name);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}
        <p role="status" className={searching ? cx('lipikit-hint') : 'lipikit-sr-only'}>
          {!groups
            ? ''
            : searching
              ? items.length
                ? t('symbols.results', { count: items.length })
                : t('symbols.none')
              : ''}
        </p>
        {failed ? (
          <p role="alert" className={cx('lipikit-hint', 'lipikit-warning')}>
            {t('symbols.failed')}
          </p>
        ) : !groups ? (
          <p className={cx('lipikit-symbols', 'lipikit-hint')}>{t('symbols.loading')}</p>
        ) : (
          <div
            // From the top again for each list.
            key={searching ? 'search' : open?.name}
            role="group"
            aria-label={searching ? title : (open?.name ?? title)}
            className={cx('lipikit-symbols')}
            onKeyDown={moveWithArrows}
          >
            {items.map((item) => (
              <button
                key={item.char}
                type="button"
                tabIndex={item.char === current ? 0 : -1}
                className={cx('lipikit-symbol')}
                data-text={item.show === item.char ? undefined : ''}
                aria-label={item.label}
                title={item.label}
                onFocus={() => {
                  setAt(item.char);
                  setShown(item);
                }}
                onPointerEnter={() => {
                  setShown(item);
                }}
                onClick={() => {
                  pick(item.char);
                }}
              >
                {item.show}
              </button>
            ))}
          </div>
        )}
        <p aria-hidden="true" className={cx('lipikit-hint')}>
          {shown ? `${shown.label} · ${codeOf(shown.char)}` : t('symbols.hint')}
        </p>
      </div>
    </Dialog>
  );
}
