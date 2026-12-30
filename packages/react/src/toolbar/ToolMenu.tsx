import type { ToolState } from '@lipikit/core';
import { useState, type ReactNode } from 'react';

import { useLipikit } from '../editor/context';
import { Menu, MenuItem, type MenuProps } from '../ui/menu';
import { Popover } from '../ui/popover';

import { PanelOptions, type PanelRenderer } from './BarTool';
import { OptionList } from './OptionList';

/** One tool as a menu row. A tool with choices unfolds them right under it. */
export function ToolRow({
  tool,
  hasPanel,
  onPanel,
}: {
  tool: ToolState;
  hasPanel: boolean;
  onPanel: (tool: ToolState) => void;
}) {
  const [unfolded, setUnfolded] = useState(false);
  const { options } = tool;
  if (!options)
    return (
      <MenuItem
        icon={tool.icon}
        shortcut={tool.shortcut}
        active={tool.active}
        disabled={tool.disabled}
        title={tool.reason}
        onSelect={() => {
          if (hasPanel) onPanel(tool);
          else tool.run();
        }}
      >
        {tool.label}
      </MenuItem>
    );
  return (
    <>
      <MenuItem
        icon={tool.icon}
        // Its button may be of no use here while one of its choices is.
        disabled={options.every((option) => option.disabled)}
        expanded={unfolded}
        onSelect={() => {
          setUnfolded(!unfolded);
        }}
      >
        {tool.label}
      </MenuItem>
      {unfolded ? <OptionList options={options} inset /> : null}
    </>
  );
}

/**
 * A menu of tools. The colours or table size of a tool in it open in its place, beside `anchor`.
 */
export function ToolMenu({
  panels,
  anchor,
  children,
  ...menu
}: Omit<MenuProps, 'children'> & {
  panels: Readonly<Record<string, PanelRenderer>>;
  anchor: HTMLElement | null;
  children: (row: (tool: ToolState) => ReactNode) => ReactNode;
}) {
  const { cx } = useLipikit();
  const [panel, setPanel] = useState<ToolState | null>(null);
  const render = panel?.panel ? panels[panel.panel] : undefined;
  const close = () => {
    setPanel(null);
  };
  return (
    <>
      <Menu {...menu}>
        {children((tool) => (
          <ToolRow
            key={tool.id}
            tool={tool}
            hasPanel={Boolean(tool.panel && panels[tool.panel])}
            onPanel={setPanel}
          />
        ))}
      </Menu>
      <Popover
        label={panel?.optionsLabel ?? panel?.label ?? ''}
        open={Boolean(render)}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        placement={menu.placement ?? 'bottom-start'}
        className={cx('lipikit-popover-pad')}
        anchor={anchor}
        trigger={<span hidden />}
      >
        {render?.(close)}
        <PanelOptions options={panel?.panelOptions} close={close} />
      </Popover>
    </>
  );
}
