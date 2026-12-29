import type { ToolOption } from '@kolom-editor/core';

import { MenuItem } from '../ui/menu';

/** The choices of one tool as menu rows; used behind ▾ and inside the `+` menu. */
export function OptionList({
  options,
  inset = false,
}: {
  options: readonly ToolOption[];
  inset?: boolean;
}) {
  // "i, ii, iii" needs a column of its own; a bullet stands right beside its name.
  const wideSample = options.some(({ sample = '' }) => sample.length > 1);
  return options.map((option) => (
    <MenuItem
      key={option.id}
      icon={option.icon}
      sample={option.sample}
      color={option.color}
      wideSample={wideSample}
      shortcut={option.shortcut}
      active={option.active}
      disabled={option.disabled}
      inset={inset}
      onSelect={option.run}
    >
      <span style={option.fontFamily ? { fontFamily: option.fontFamily } : undefined}>
        {option.label}
      </span>
    </MenuItem>
  ));
}
