import type { Tool, ToolContext, ToolState } from './types';

const read = <T>(value: T | ((context: ToolContext) => T), context: ToolContext) =>
  typeof value === 'function' ? (value as (context: ToolContext) => T)(context) : value;

/** The tool as it is right now, or null when it can't exist here. */
export function resolveTool(
  tool: Tool,
  context: ToolContext,
  shortcut: string | false | undefined = undefined,
): ToolState | null {
  if (tool.isAvailable && !tool.isAvailable(context)) return null;
  const { t } = context;
  const label = t(tool.label);
  const keys = shortcut === false ? undefined : (shortcut ?? tool.shortcut);
  const disabled = tool.isDisabled?.(context) ?? false;
  const color = tool.color?.(context);
  const options = tool.options?.(context);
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
    // What ▾ is called: the list of choices, or the panel.
    ...(options || tool.optionsLabel ? { optionsLabel: t(tool.optionsLabel ?? tool.label) } : {}),
    ...(color ? { color } : {}),
    run: () => tool.run?.(context),
  };
}
