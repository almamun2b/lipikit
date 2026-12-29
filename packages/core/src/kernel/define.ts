import type { Block, LipikitPlugin, Tool } from './types';

const ID = /^[a-z][\w-]*$/i;

const check = (kind: string, id: string) => {
  if (!ID.test(id))
    throw new Error(`Lipikit: ${kind} "${id}" needs a name of letters, digits, "-" or "_".`);
};

export function defineTool(tool: Tool): Tool {
  check('tool', tool.id);
  return tool;
}

export function defineBlock(block: Block): Block {
  check('block', block.id);
  return block;
}

export function definePlugin(plugin: LipikitPlugin): LipikitPlugin {
  check('plugin', plugin.name);
  plugin.tools?.forEach(defineTool);
  plugin.blocks?.forEach(defineBlock);
  return plugin;
}
