import type { ToolOption, ToolState } from '@lipikit/core';
import type { ReactNode } from 'react';

import { useLipikit } from '../editor/context';
import { BlockSelect } from '../controls/BlockSelect';
import { ColorPanel } from '../controls/ColorPanel';
import { FontFamilyControl } from '../controls/FontFamily';
import { FontSizeControl } from '../controls/FontSize';
import { TableGrid } from '../controls/TableGrid';
import { Icon } from '../icons';
import { Button } from '../ui/button';
import { Menu } from '../ui/menu';
import { afterClose, Popover } from '../ui/popover';

import { OptionList } from './OptionList';

/** What a tool's `panel` draws; add your own with the `panels` prop. */
export type PanelRenderer = (close: () => void) => ReactNode;

export const builtinPanels: Readonly<Record<string, PanelRenderer>> = {
  ink: (close) => <ColorPanel use="ink" close={close} />,
  mark: (close) => <ColorPanel use="mark" close={close} />,
  tableGrid: (close) => <TableGrid close={close} />,
};

/** What a tool's `control` draws in place of a button. */
export type ControlRenderer = (tool: ToolState) => ReactNode;

export const builtinControls: Readonly<Record<string, ControlRenderer>> = {
  blockSelect: (tool) => <BlockSelect tool={tool} />,
  fontFamily: () => <FontFamilyControl />,
  fontSize: () => <FontSizeControl />,
};

export interface Extras {
  panels: Readonly<Record<string, PanelRenderer>>;
  controls: Readonly<Record<string, ControlRenderer>>;
}

/** Options of your own under the panel of a tool, such as under its colours. */
export function PanelOptions({
  options,
  close,
}: {
  options: readonly ToolOption[] | undefined;
  close: () => void;
}) {
  const { cx } = useLipikit();
  if (!options?.length) return null;
  return (
    <div className={cx('lipikit-panel-options')}>
      {options.map(({ id, icon, label, disabled, run }) => (
        <Button
          key={id}
          {...(icon ? { icon } : {})}
          disabled={disabled}
          onClick={() => {
            close();
            afterClose(run);
          }}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

/** One tool of the bar: a button, and behind its ▾ the other ways to use it. */
export function BarTool({ tool, panels, controls }: { tool: ToolState } & Extras) {
  const { part, cx } = useLipikit();
  const control = controls[tool.control];
  if (control) return control(tool);
  const why = tool.disabled && tool.reason ? `${tool.label}: ${tool.reason}` : undefined;
  const button = (
    <Button
      icon={tool.icon}
      label={tool.barLabel}
      disabled={tool.disabled}
      active={tool.active}
      color={tool.color}
      shortcut={tool.shortcut}
      {...(why ? { title: why } : {})}
      onClick={tool.run}
    />
  );
  const panel = tool.panel ? panels[tool.panel] : undefined;
  if (tool.options && tool.listOnly)
    return (
      <Menu
        label={tool.optionsLabel ?? tool.label}
        trigger={
          <Button
            icon={tool.icon}
            label={tool.label}
            className="lipikit-button-list"
            data-active={tool.active || undefined}
          >
            <Icon name="chevron-down" />
          </Button>
        }
      >
        <OptionList options={tool.options} />
      </Menu>
    );
  if (!tool.options && !panel) return button;
  const more = tool.optionsLabel ?? tool.label;
  const arrow = (
    <button type="button" aria-label={more} title={more} className={cx('lipikit-arrow')}>
      <Icon name="chevron-down" />
    </button>
  );
  return (
    <span {...part('split-button')}>
      {button}
      {panel ? (
        <Popover label={more} trigger={arrow} className="lipikit-popover-pad">
          {(close) => (
            <>
              {panel(close)}
              <PanelOptions options={tool.panelOptions} close={close} />
            </>
          )}
        </Popover>
      ) : (
        <Menu label={more} trigger={arrow}>
          <OptionList options={tool.options ?? []} />
        </Menu>
      )}
    </span>
  );
}
