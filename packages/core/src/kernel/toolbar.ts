/** Rows of groups of tool ids. */
export type ToolbarLayout = string[][][];

/** `"bold italic | link"`, several such rows, or `false` for no toolbar. */
export type ToolbarInput = string | readonly string[] | false;

/** `|` separates groups, spaces separate tools; each string of an array is a row. */
export function parseToolbar(input: ToolbarInput): ToolbarLayout {
  if (input === false) return [];
  const rows = typeof input === 'string' ? [input] : input;
  return rows
    .map((row) =>
      row
        .split('|')
        .map((group) => group.split(/\s+/).filter(Boolean))
        .filter((group) => group.length),
    )
    .filter((row) => row.length);
}

export const toolIds = (layout: ToolbarLayout): string[] => layout.flat(2);
