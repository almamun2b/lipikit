import { fontSizeAtCursor, fontSizeOf, setFontSize } from '@lipikit/core';
import { useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { Icon } from '../icons';
import { isEnter } from '../ui/keys';
import { Menu, MenuItem } from '../ui/menu';

/**
 * Type a size and press Enter, step with the arrow keys, or pick a preset. It always shows the
 * size at the cursor; "Default" takes the set size off again.
 */
export function FontSizeControl() {
  const { kit, editor, t, cx } = useLipikit();
  const { content } = kit;
  const shown = fontSizeAtCursor(content, editor);
  const set = fontSizeOf(content, editor.getAttributes('textStyle').fontSize);
  const [draft, setDraft] = useState<string | null>(null);
  const apply = (size: number | null, focus = true) => {
    setFontSize(kit.context(editor), size, focus);
  };

  const commit = () => {
    if (draft === null) return;
    const size = Number.parseFloat(draft);
    setDraft(null);
    if (!draft.trim()) apply(null);
    else if (!Number.isNaN(size)) apply(size);
  };
  /** What text without a size of its own is drawn in. */
  const base = () =>
    Math.round(Number.parseFloat(getComputedStyle(editor.view.dom).fontSize)) || 16;
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isEnter(event)) {
      event.preventDefault();
      commit();
    } else if (event.key === 'Escape') {
      setDraft(null);
      editor.commands.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const from = (draft === null ? shown : Number.parseFloat(draft)) ?? base();
      setDraft(null);
      apply((Number.isNaN(from) ? base() : from) + (event.key === 'ArrowUp' ? 1 : -1), false);
    }
  };

  return (
    <div role="group" aria-label={t('tool.fontSize')} className={cx('lipikit-size')}>
      <input
        className={cx('lipikit-size-input')}
        inputMode="decimal"
        aria-label={t('size.input')}
        title={t('size.input')}
        value={draft ?? (shown === null ? '' : String(shown))}
        onChange={(event) => {
          setDraft(event.target.value.replace(/[^\d.]/g, '').slice(0, 4));
        }}
        onFocus={(event) => {
          event.target.select();
        }}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
      <Menu
        label={t('tool.fontSize')}
        className="lipikit-menu-sizes"
        trigger={
          <button
            type="button"
            className={cx('lipikit-size-arrow')}
            aria-label={t('size.choose')}
            title={t('size.choose')}
          >
            <Icon name="chevron-down" />
          </button>
        }
      >
        <MenuItem
          onSelect={() => {
            apply(null);
          }}
        >
          {/* In normal text the default is the base size; a heading's default is its own. */}
          {editor.isActive('paragraph') ? t('size.plain', { size: base() }) : t('font.default')}
        </MenuItem>
        {content.fontSize.presets.map((size) => (
          <MenuItem
            key={size}
            active={set === size}
            onSelect={() => {
              apply(size);
            }}
          >
            {size}
          </MenuItem>
        ))}
      </Menu>
    </div>
  );
}
