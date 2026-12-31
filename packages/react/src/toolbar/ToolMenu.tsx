import type { ToolState } from '@lipikit/core';
import { useState, type ReactNode } from 'react';

import { useLipikit } from '../editor/context';
import { Menu, MenuGroup, MenuItem, type MenuProps } from '../ui/menu';
import { Popover } from '../ui/popover';

import { PanelOptions, type PanelRenderer } from './BarTool';
import { OptionList } from './OptionList';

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
        disabled={options.every((option) => option.disabled)}
        expanded={unfolded}
        onSelect={() => {
          setUnfolded(!unfolded);
        }}
      >
        {tool.label}
      </MenuItem>
      {unfolded ? (
        <MenuGroup label={tool.label}>
          <OptionList options={options} inset />
        </MenuGroup>
      ) : null}
    </>
  );
}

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
