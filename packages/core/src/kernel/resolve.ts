import type { OwnToolOption, Tool, ToolContext, ToolOption, ToolState } from './types';

const read = <T>(value: T | ((context: ToolContext) => T), context: ToolContext) =>
  typeof value === 'function' ? (value as (context: ToolContext) => T)(context) : value;

/** The choices of a tool with yours among them. */
function withOwn(tool: Tool, context: ToolContext, own: readonly OwnToolOption[]) {
  const usual = tool.options?.(context);
  if (!own.length) return usual;
  const { t } = context;
  const mine = (at: 'start' | 'end') =>
    own
      .filter((option) => (option.at ?? 'end') === at)
      .map(({ id, label, icon, isDisabled, run }): ToolOption => ({
        id: `own-${id}`,
        label: t(label),
        ...(icon ? { icon } : {}),
        ...(isDisabled?.(context) ? { disabled: true } : {}),
        run: () => {
          run(context);
        },
      }));
  // What the button itself does stays in reach where only the list is shown, as in the `+` menu.
  const itself: ToolOption[] =
    usual || tool.panel || !tool.run
      ? []
      : [
          {
            id: tool.id,
            label: t(tool.label),
            icon: read(tool.icon, context),
            ...(tool.isDisabled?.(context) ? { disabled: true } : {}),
            run: () => tool.run?.(context),
          },
        ];
  return [...mine('start'), ...(usual ?? itself), ...mine('end')];
}

/** The tool as it is right now, or null when it can't exist here. */
export function resolveTool(
  tool: Tool,
  context: ToolContext,
  shortcut: string | false | undefined = undefined,
  own: readonly OwnToolOption[] = [],
): ToolState | null {
  if (tool.isAvailable && !tool.isAvailable(context)) return null;
  const { t } = context;
  const label = t(tool.label);
  const keys = shortcut === false ? undefined : (shortcut ?? tool.shortcut);
  const disabled = tool.isDisabled?.(context) ?? false;
  const color = tool.color?.(context);
  const list = withOwn(tool, context, own);
  const options = tool.panel ? tool.options?.(context) : list;
  return {
    id: tool.id,
    label,
    barLabel: tool.barLabel?.(context) ?? label,
    icon: read(tool.icon, context),
    group: tool.group ?? 'custom',
    section: tool.section ?? 'tools',
    control: tool.control ?? 'button',
    listOnly: tool.listOnly ?? false,
    pinned: tool.pinned ?? false,
    late: tool.late ?? false,
    end: tool.end ?? false,
    whileReadOnly: tool.whileReadOnly ?? false,
    active: tool.isActive?.(context),
    disabled,
    value: tool.value?.(context) ?? null,
    ...(keys ? { shortcut: keys } : {}),
    ...(tool.panel ? { panel: tool.panel } : {}),
    ...(disabled && tool.disabledReason ? { reason: t(tool.disabledReason) } : {}),
    ...(options ? { options } : {}),
    ...(tool.panel && own.length && list ? { panelOptions: list } : {}),
    // What ▾ is called: the list of choices, or the panel.
    ...(options || tool.optionsLabel ? { optionsLabel: t(tool.optionsLabel ?? tool.label) } : {}),
    ...(color ? { color } : {}),
    run: () => tool.run?.(context),
  };
}
