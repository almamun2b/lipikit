import type { ToolOption } from '@lipikit/core';

import { MenuItem } from '../ui/menu';

export function OptionList({
  options,
  inset = false,
}: {
  options: readonly ToolOption[];
  inset?: boolean;
}) {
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
      choice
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
