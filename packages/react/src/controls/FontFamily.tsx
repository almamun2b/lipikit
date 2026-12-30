import { fontOf, setFont, type TextFont } from '@lipikit/core';
import { useId, useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { Icon } from '../icons';
import { Button } from '../ui/button';
import { isEnter } from '../ui/keys';
import { afterClose, Popover } from '../ui/popover';

import { useDeviceFonts } from './use-fonts';

/** The font at the cursor, and a searchable list of the fonts there are. */
export function FontFamilyControl() {
  const { kit, editor, t, cx } = useLipikit();
  const current = fontOf(kit.content, editor.getAttributes('textStyle').fontFamily);
  return (
    <Popover
      label={t('tool.fontFamily')}
      className="lipikit-popover-fonts"
      trigger={
        <button
          type="button"
          className={cx('lipikit-select', 'lipikit-select-font')}
          aria-label={t('font.label', { name: current?.name ?? t('font.default') })}
          title={t('tool.fontFamily')}
        >
          <span
            className={cx('lipikit-select-text')}
            data-empty={!current}
            style={current ? { fontFamily: current.stack } : undefined}
          >
            {current?.name ?? t('tool.fontFamily')}
          </span>
          <Icon name="chevron-down" />
        </button>
      }
    >
      {(close) => <FontList value={current?.stack ?? ''} close={close} />}
    </Popover>
  );
}

interface Row extends TextFont {
  group?: string;
}

function FontList({ value, close }: { value: string; close: () => void }) {
  const { kit, editor, t, cx } = useLipikit();
  const id = useId();
  const device = useDeviceFonts(kit.content);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const all: Row[] = [
    { name: t('font.default'), stack: '' },
    ...kit.content.fonts.map((font) => ({ ...font, group: t('font.listed') })),
    ...device.fonts.map((font) => ({ ...font, group: t('font.device') })),
  ];
  const wanted = query.trim().toLowerCase();
  const rows = all.filter((row) => row.name.toLowerCase().includes(wanted));
  const index = Math.min(active, Math.max(0, rows.length - 1));

  const pick = (row: Row) => {
    close();
    afterClose(() => {
      setFont(kit.context(editor), row.stack);
    });
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setActive((index + step + rows.length) % Math.max(1, rows.length));
    } else if (isEnter(event)) {
      event.preventDefault();
      const row = rows[index];
      if (row) pick(row);
    }
  };

  return (
    <>
      <div className={cx('lipikit-search')}>
        <Icon name="find" />
        <input
          type="text"
          role="combobox"
          className={cx('lipikit-search-input')}
          data-autofocus=""
          autoComplete="off"
          spellCheck={false}
          aria-label={t('font.search')}
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={rows.length ? `${id}-${index}` : undefined}
          placeholder={t('font.search')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      <div
        id={`${id}-list`}
        role="listbox"
        aria-label={t('font.list')}
        className={cx('lipikit-list')}
      >
        {rows.map((row, i) => (
          // The search field keeps the focus and handles the keys.
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events
          <div
            key={`${row.group ?? ''}-${row.name}`}
            id={`${id}-${i}`}
            role="option"
            tabIndex={-1}
            aria-selected={row.stack === value}
            data-highlighted={i === index || undefined}
            className={cx('lipikit-option')}
            ref={(node) => {
              if (i === index) node?.scrollIntoView({ block: 'nearest' });
            }}
            onPointerEnter={() => {
              setActive(i);
            }}
            onClick={() => {
              pick(row);
            }}
          >
            {row.group && rows[i - 1]?.group !== row.group ? (
              <span aria-hidden="true" className={cx('lipikit-option-group')}>
                {row.group}
              </span>
            ) : null}
            <span style={row.stack ? { fontFamily: row.stack } : undefined}>{row.name}</span>
          </div>
        ))}
      </div>
      {rows.length ? null : (
        <p className={cx('lipikit-hint', 'lipikit-pad')}>{t('font.noMatch')}</p>
      )}
      <div className={cx('lipikit-popover-foot')}>
        {kit.content.deviceFonts && (device.all === 'ask' || device.all === 'loading') ? (
          <Button
            variant="outline"
            disabled={device.all === 'loading'}
            onClick={() => void device.showAll()}
          >
            {t('font.showAll')}
          </Button>
        ) : null}
        <p role="status" className={cx('lipikit-hint')}>
          {t(
            device.all === 'denied'
              ? 'font.denied'
              : device.all === 'unsupported'
                ? 'font.unsupported'
                : 'font.fallback',
          )}
        </p>
      </div>
    </>
  );
}
