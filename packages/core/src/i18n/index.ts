import { bn } from './bn';
import { en } from './en';
import type { MessageCatalog } from './translate';

/** The catalogues that come with the editor. */
export const builtinMessages: MessageCatalog = { en, bn };

export { bn, en };
export * from './dates';
export type { MessageKey } from './en';
export * from './translate';
