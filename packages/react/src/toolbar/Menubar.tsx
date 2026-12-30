import type { MenuLayout, ToolState } from '@lipikit/core';
import { Fragment, useRef, useState, type KeyboardEvent } from 'react';

import { useLipikit } from '../editor/context';
import { useEditorVersion } from '../editor/use-editor-version';
import { horizontalKeys } from '../ui/direction';
import { MenuSeparator } from '../ui/menu';

import { builtinPanels, type PanelRenderer } from './BarTool';
import { ToolMenu } from './ToolMenu';

function BarMenu({
  menu,
  groups,
  panels,
  open,
  tabbable,
  onOpen,
  onStep,
  onHover,
  onFocus,
  register,
}: {
  menu: MenuLayout;
  groups: ToolState[][];
  panels: Readonly<Record<string, PanelRenderer>>;
  open: boolean;
  tabbable: boolean;
  onOpen: (open: boolean) => void;
  onStep: (step: -1 | 1) => void;
  onHover: () => void;
  onFocus: () => void;
  register: (element: HTMLButtonElement | null) => void;
}) {
  const { t, cx } = useLipikit();
  const [button, setButton] = useState<HTMLButtonElement | null>(null);
  const label = t(menu.label);
  return (
    <ToolMenu
      label={label}
      open={open}
      onOpenChange={onOpen}
      onSideArrow={onStep}
      panels={panels}
      anchor={button}
      trigger={
        <button
          ref={(element) => {
            setButton(element);
            register(element);
          }}
          type="button"
          role="menuitem"
          tabIndex={tabbable ? 0 : -1}
          className={cx('lipikit-menubar-item')}
          data-active={open || undefined}
          onMouseEnter={onHover}
          onFocus={onFocus}
        >
          {label}
        </button>
      }
    >
      {(row) =>
        groups.map((group, i) => (
          <Fragment key={group[0]!.id}>
            {i ? <MenuSeparator /> : null}
            {group.map(row)}
          </Fragment>
        ))
      }
    </ToolMenu>
  );
}

/** The row of named menus, as in a word processor. Its menus come from the `menubar` option. */
export function LipikitMenubar({ panels }: { panels?: Readonly<Record<string, PanelRenderer>> }) {
  const { editor, kit, t, part, label, tool, focusMode } = useLipikit();
  useEditorVersion(editor);
  const [open, setOpen] = useState<number | null>(null);
  const [current, setCurrent] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const menus = kit.menubar.flatMap((menu) => {
    const groups = menu.groups
      .map((group) =>
        group.flatMap((id) => {
          const state = tool(id);
          // A field of the bar, such as the font size, has no row in a menu.
          return state && (state.control === 'button' || state.options) ? [state] : [];
        }),
      )
      .filter((group) => group.length);
    return groups.length ? [{ menu, groups }] : [];
  });
  if (!menus.length || focusMode) return null;

  const go = (index: number, andOpen: boolean) => {
    const next = (index + menus.length) % menus.length;
    setCurrent(next);
    setOpen(andOpen ? next : null);
    if (!andOpen) buttons.current[next]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Keys pressed inside an open menu are that menu's.
    if (!(event.target instanceof HTMLButtonElement)) return;
    const from = buttons.current.indexOf(event.target);
    if (from < 0) return;
    const { back, onward } = horizontalKeys(event.currentTarget);
    const to = {
      [back]: from - 1,
      [onward]: from + 1,
      Home: 0,
      End: menus.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    go(to, open !== null);
  };

  return (
    <div
      role="menubar"
      tabIndex={-1}
      aria-label={t('menubar.label', { label })}
      onKeyDown={onKeyDown}
      {...part('menubar')}
    >
      {menus.map(({ menu, groups }, i) => (
        <BarMenu
          key={menu.id}
          menu={menu}
          groups={groups}
          panels={{ ...builtinPanels, ...panels }}
          open={open === i}
          tabbable={i === Math.min(current, menus.length - 1)}
          onOpen={(next) => {
            if (next) {
              setCurrent(i);
              setOpen(i);
            } else setOpen((now) => (now === i ? null : now));
          }}
          onStep={(step) => go(i + step, true)}
          onHover={() => {
            if (open !== null && open !== i) go(i, true);
          }}
          onFocus={() => setCurrent(i)}
          register={(element) => {
            buttons.current[i] = element;
          }}
        />
      ))}
    </div>
  );
}
