import type { ToolState } from '@lipikit/core';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';

import { useLipikit } from '../editor/context';
import { useEditorVersion } from '../editor/use-editor-version';

import {
  BarTool,
  builtinControls,
  builtinPanels,
  type ControlRenderer,
  type PanelRenderer,
} from './BarTool';
import { MoreMenu } from './MoreMenu';
import { splitRow, type BarItem } from './split';
import { useToolbarKeys } from './use-toolbar-keys';

/** Below this the block select shrinks and the font controls move into the `+` menu. */
const COMPACT_BELOW = 420;
const COMPACT_HIDDEN = ['fontFamily', 'fontSize'];

export interface ToolbarProps {
  /** Your own panels and controls, by the name a tool gives in `panel` or `control`. */
  panels?: Readonly<Record<string, PanelRenderer>>;
  controls?: Readonly<Record<string, ControlRenderer>>;
}

interface RowTool {
  state: ToolState;
  group: number;
}

const px = (value: string) => Number.parseFloat(value) || 0;

interface Measured {
  widths: Map<string, number>;
  available: number;
  gap: number;
  divider: number;
  more: number;
}

function ToolbarRow({
  tools,
  extra,
  last,
  panels,
  controls,
}: {
  tools: RowTool[];
  /** Tools listed in `+` whatever the width. */
  extra: ToolState[];
  /** Only the last row has the `+` button. */
  last: boolean;
} & Required<ToolbarProps>) {
  const { part, cx, kit } = useLipikit();
  const ref = useRef<HTMLDivElement>(null);
  const cache = useRef(new Map<string, number>());
  const [measured, setMeasured] = useState<Measured>({
    widths: new Map(),
    available: 0,
    gap: 0,
    divider: 0,
    more: 0,
  });
  const compact = measured.available > 0 && measured.available < COMPACT_BELOW;
  const hasMenu = last && kit.moreMenu !== null;

  const measure = () => {
    const row = ref.current;
    if (!row) return;
    const style = getComputedStyle(row);
    const available = row.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
    for (const item of row.querySelectorAll<HTMLElement>('[data-tool]'))
      if (item.offsetWidth) cache.current.set(item.dataset.tool ?? '', item.offsetWidth);
    const divider = row.querySelector<HTMLElement>('[data-divider]:not([hidden])');
    const dividerStyle = divider ? getComputedStyle(divider) : null;
    const next: Measured = {
      widths: new Map(cache.current),
      available,
      gap: px(style.columnGap),
      divider: divider
        ? divider.offsetWidth + px(dividerStyle!.marginLeft) + px(dividerStyle!.marginRight)
        : measured.divider,
      more: row.querySelector<HTMLElement>('[data-more]')?.offsetWidth ?? 0,
    };
    const same =
      next.available === measured.available &&
      next.gap === measured.gap &&
      next.divider === measured.divider &&
      next.more === measured.more &&
      next.widths.size === measured.widths.size &&
      [...next.widths].every(([id, width]) => measured.widths.get(id) === width);
    if (!same) setMeasured(next);
  };

  // Before the browser paints, so the row never shows tools that don't fit.
  useLayoutEffect(measure);
  const latest = useRef(measure);
  latest.current = measure;
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      latest.current();
    });
    observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, []);

  const forced = new Set(compact ? COMPACT_HIDDEN : []);
  const items: BarItem[] = tools
    .filter((tool) => !forced.has(tool.state.id))
    .map(({ state, group }) => ({
      id: state.id,
      group,
      width: measured.widths.get(state.id) ?? 0,
      pinned: state.pinned || state.control !== 'button',
      late: state.late,
      end: state.end,
    }));
  const { shown } = splitRow(items, measured);
  const visible = tools.filter((tool) => shown.has(tool.state.id));
  const hidden = tools.filter((tool) => !shown.has(tool.state.id)).map((tool) => tool.state);
  // A phone has no room for the tools of the right end: they are in `+`.
  const ordered = [
    ...tools.filter((tool) => !tool.state.end),
    ...tools.filter((tool) => tool.state.end),
  ];
  const firstEnd = visible.find((tool) => tool.state.end)?.state.id;
  let previous: number | null = null;

  return (
    <div ref={ref} className={cx('lipikit-toolbar-row')} data-compact={compact || undefined}>
      {ordered.map(({ state, group }) => {
        const isShown = shown.has(state.id);
        const divided = isShown && previous !== null && previous !== group;
        if (isShown) previous = group;
        return (
          <Fragment key={state.id}>
            {state.id === firstEnd ? <span className={cx('lipikit-spacer')} /> : null}
            <span
              aria-hidden="true"
              data-divider=""
              hidden={!divided}
              className={cx('lipikit-divider')}
            />
            <span {...part('toolbar-group')} data-tool={state.id} hidden={!isShown}>
              <BarTool tool={state} panels={panels} controls={controls} />
            </span>
          </Fragment>
        );
      })}
      {firstEnd ? null : <span className={cx('lipikit-spacer')} />}
      {hasMenu && (hidden.length > 0 || extra.length > 0) ? (
        <span data-more="">
          <MoreMenu tools={[...hidden, ...extra]} panels={panels} />
        </span>
      ) : null}
    </div>
  );
}

/** The tools named by the `toolbar` option, one row per entry. */
export function LipikitToolbar({ panels, controls }: ToolbarProps) {
  const { editor, kit, t, part, label, tool, focusMode } = useLipikit();
  useEditorVersion(editor);
  const ref = useRef<HTMLDivElement>(null);
  const onKeyDown = useToolbarKeys(ref, () => editor.commands.focus());
  if (focusMode) return null;
  const rows = kit.toolbar.map((groups) =>
    groups.flatMap((ids, group) =>
      ids.flatMap((id) => {
        const state = tool(id);
        return state ? [{ state, group }] : [];
      }),
    ),
  );
  const more = (kit.moreMenu ?? []).flatMap((id) => tool(id) ?? []);
  const writes = editor.isEditable;
  const reading = writes
    ? []
    : [...rows.flatMap((row) => row.map(({ state }) => state)), ...more].filter(
        ({ whileReadOnly }) => whileReadOnly,
      );
  if (writes ? !rows.length && !more.length : !reading.length) return null;
  const extra = writes ? more : [];
  const list = !writes
    ? [reading.map((state) => ({ state, group: 0 }))]
    : rows.length
      ? rows
      : [[]];
  return (
    <div
      ref={ref}
      role="toolbar"
      tabIndex={-1}
      aria-label={t('toolbar.label', { label })}
      onKeyDown={onKeyDown}
      {...part('toolbar')}
    >
      {list.map((tools, i) => (
        <ToolbarRow
          key={i}
          tools={tools}
          extra={i === list.length - 1 ? extra : []}
          last={i === list.length - 1}
          panels={{ ...builtinPanels, ...panels }}
          controls={{ ...builtinControls, ...controls }}
        />
      ))}
    </div>
  );
}
