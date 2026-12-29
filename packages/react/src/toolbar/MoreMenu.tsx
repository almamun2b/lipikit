import { SECTIONS, type ToolState } from '@kolom-editor/core';
import { useState } from 'react';

import { useKolom } from '../editor/context';
import { Button } from '../ui/button';
import { Menu, MenuHeading, MenuItem } from '../ui/menu';
import { Popover } from '../ui/popover';

import type { PanelRenderer } from './BarTool';
import { OptionList } from './OptionList';

/** One tool as a menu row. A tool with choices unfolds them right under it. */
function ToolRow({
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
 * The `+` at the end of the bar. It holds the tools with no button of their own, and any tool
 * the bar had no room for: a tool is here only while it is not in the bar, so nothing appears twice.
 */
export function MoreMenu({
  tools,
  panels,
}: {
  tools: readonly ToolState[];
  panels: Readonly<Record<string, PanelRenderer>>;
}) {
  const { t } = useKolom();
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  // The colours or table size of a tool that is in this menu open in its place.
  const [panel, setPanel] = useState<ToolState | null>(null);
  const render = panel?.panel ? panels[panel.panel] : undefined;
  return (
    <>
      <Menu
        label={t('menu.more')}
        placement="bottom-end"
        className="kolom-menu-more"
        trigger={<Button ref={setButton} icon="more" label={t('menu.more')} />}
      >
        {SECTIONS.map((section) => {
          const list = tools.filter((tool) => tool.section === section);
          if (!list.length) return null;
          return (
            <div key={section} role="group" aria-label={t(`section.${section}`)}>
              <MenuHeading>{t(`section.${section}`)}</MenuHeading>
              {list.map((tool) => (
                <ToolRow
                  key={tool.id}
                  tool={tool}
                  hasPanel={Boolean(tool.panel && panels[tool.panel])}
                  onPanel={setPanel}
                />
              ))}
            </div>
          );
        })}
      </Menu>
      <Popover
        label={panel?.optionsLabel ?? panel?.label ?? ''}
        open={Boolean(render)}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
        placement="bottom-end"
        className="kolom-popover-pad"
        anchor={button}
        trigger={<span hidden />}
      >
        {render?.(() => {
          setPanel(null);
        })}
      </Popover>
    </>
  );
}
