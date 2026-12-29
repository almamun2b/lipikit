import type { ToolState } from '@kolom-editor/core';

import { useKolom } from '../editor/context';
import { Icon } from '../icons';
import { Menu, MenuItem } from '../ui/menu';

/** What kind of text block the cursor is in, and a way to change it. */
export function BlockSelect({ tool }: { tool: ToolState }) {
  const { cx } = useKolom();
  const options = tool.options ?? [];
  const current = options.find((option) => option.id === tool.value) ?? options[0];
  if (!current) return null;
  return (
    <Menu
      label={tool.label}
      className="kolom-menu-blocks"
      trigger={
        <button
          type="button"
          className={cx('kolom-select', 'kolom-select-block')}
          aria-label={`${current.label}, ${tool.label}`}
          title={tool.label}
        >
          {current.icon ? <Icon name={current.icon} /> : null}
          <span className={cx('kolom-select-text')}>{current.label}</span>
          <Icon name="chevron-down" />
        </button>
      }
    >
      {options.map((option) => (
        <MenuItem key={option.id} icon={option.icon} active={option.active} onSelect={option.run}>
          <span className={cx('kolom-menu-split')}>
            <span>{option.label}</span>
            <code className={cx('kolom-menu-tag')}>{option.sample}</code>
          </span>
        </MenuItem>
      ))}
    </Menu>
  );
}
