import type { ToolState } from '@lipikit/core';

import { useLipikit } from '../editor/context';
import { Icon } from '../icons';
import { Menu, MenuItem } from '../ui/menu';

/** What kind of text block the cursor is in, and a way to change it. */
export function BlockSelect({ tool }: { tool: ToolState }) {
  const { cx } = useLipikit();
  const options = tool.options ?? [];
  const current = options.find((option) => option.id === tool.value) ?? options[0];
  if (!current) return null;
  return (
    <Menu
      label={tool.label}
      className="lipikit-menu-blocks"
      trigger={
        <button
          type="button"
          className={cx('lipikit-select', 'lipikit-select-block')}
          aria-label={`${current.label}, ${tool.label}`}
          title={tool.label}
        >
          {current.icon ? <Icon name={current.icon} /> : null}
          <span className={cx('lipikit-select-text')}>{current.label}</span>
          <Icon name="chevron-down" />
        </button>
      }
    >
      {options.map((option) => (
        <MenuItem key={option.id} icon={option.icon} active={option.active} onSelect={option.run}>
          <span className={cx('lipikit-menu-split')}>
            <span>{option.label}</span>
            <code className={cx('lipikit-menu-tag')}>{option.sample}</code>
          </span>
        </MenuItem>
      ))}
    </Menu>
  );
}
