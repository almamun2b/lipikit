import {
  colorAtCursor,
  hardToRead,
  isCustomColor,
  markStyle,
  setHighlight,
  setTextColor,
} from '@kolom-editor/core';
import { useState, type CSSProperties } from 'react';

import { useKolom } from '../editor/context';
import { moveWithArrows } from '../ui/arrow-keys';
import { Icon } from '../icons';
import { Button } from '../ui/button';
import { afterClose } from '../ui/popover';

import { ColorPicker } from './ColorPicker';

/** `"a: b; c: d"` as React wants it. */
const styleOf = (css: string): CSSProperties =>
  Object.fromEntries(
    css
      .split(';')
      .map((part) => part.split(':').map((side) => side.trim()))
      .map(([property = '', value = '']) => [
        property.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
        value,
      ]),
  );

/** The colours for text (`ink`) or behind it (`mark`). */
export function ColorPanel({ use, close }: { use: 'ink' | 'mark'; close: () => void }) {
  const { kit, editor, t, cx, backgrounds } = useKolom();
  const { content } = kit;
  const set = colorAtCursor(content, editor, use);
  // "" is the highlight without a colour of its own.
  const value = use === 'mark' ? (set ?? (editor.isActive('highlight') ? '' : null)) : set;
  const custom = isCustomColor(value);
  const [more, setMore] = useState(custom);
  const swatches = use === 'ink' ? content.textColors : content.highlightColors;

  const pick = (color: string | null) => {
    close();
    afterClose(() => {
      const context = kit.context(editor);
      if (use === 'ink') setTextColor(context, color);
      else setHighlight(context, color);
    });
  };

  return (
    <div className={cx('kolom-colors')}>
      <div
        role="group"
        aria-label={t(use === 'ink' ? 'color.ink' : 'color.mark')}
        className={cx('kolom-swatches')}
        onKeyDown={moveWithArrows}
      >
        {use === 'mark' ? (
          <button
            type="button"
            data-autofocus=""
            className={cx('kolom-swatch', 'kolom-swatch-theme')}
            aria-label={t('color.theme')}
            title={t('color.theme')}
            aria-pressed={value === ''}
            onClick={() => {
              pick('');
            }}
          >
            <span aria-hidden="true">A</span>
          </button>
        ) : null}
        {swatches.map((swatch, index) => (
          <button
            key={swatch.value}
            type="button"
            data-autofocus={use === 'ink' && index === 0 ? '' : undefined}
            className={cx('kolom-swatch')}
            aria-label={t(swatch.name)}
            title={t(swatch.name)}
            aria-pressed={value === swatch.value}
            style={use === 'ink' ? { color: swatch.value } : { background: swatch.value }}
            onClick={() => {
              pick(swatch.value);
            }}
          >
            <span aria-hidden="true">A</span>
          </button>
        ))}
        <button
          type="button"
          className={cx('kolom-swatch', 'kolom-swatch-none')}
          aria-label={t(`color.none.${use}`)}
          title={t(`color.none.${use}`)}
          onClick={() => {
            pick(null);
          }}
        >
          <Icon name="close" />
        </button>
      </div>
      {content.customColors ? (
        <>
          <Button
            variant="plain"
            className="kolom-button-wide"
            aria-expanded={more}
            onClick={() => {
              setMore(!more);
            }}
          >
            {t('color.more')}
          </Button>
          {more ? (
            <CustomColor
              use={use}
              start={custom && value ? value : use === 'ink' ? '#d9363e' : '#ffe08a'}
              backgrounds={backgrounds}
              onPick={pick}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function CustomColor({
  use,
  start,
  backgrounds,
  onPick,
}: {
  use: 'ink' | 'mark';
  start: string;
  backgrounds: { dark: string; light: string };
  onPick: (color: string) => void;
}) {
  const { t, cx } = useKolom();
  const [color, setColor] = useState(start);
  const [valid, setValid] = useState(true);
  // Behind text, black or white letters come with the colour, so those can always be read.
  const hard = use === 'ink' ? hardToRead(color, backgrounds) : [];
  const submit = () => {
    if (valid) onPick(color);
  };
  return (
    <div className={cx('kolom-custom-color')}>
      <ColorPicker
        value={color}
        onChange={(next) => {
          setValid(next !== null);
          if (next) setColor(next);
        }}
        onSubmit={submit}
      />
      {use === 'ink' ? (
        <p role="status" className={cx('kolom-hint', hard.length > 0 && 'kolom-warning')}>
          {hard.length
            ? t('color.hard', { themes: hard.map((theme) => t(`theme.${theme}`)).join(', ') })
            : t('color.readable')}
        </p>
      ) : null}
      <div className={cx('kolom-row', 'kolom-row-between')}>
        <span
          aria-hidden="true"
          className={cx('kolom-color-sample')}
          style={use === 'ink' ? { color } : styleOf(markStyle(color))}
        >
          {t('color.sample')}
        </span>
        <Button variant="primary" disabled={!valid} onClick={submit}>
          {t('color.use')}
        </Button>
      </div>
    </div>
  );
}
