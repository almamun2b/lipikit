/** Marks that say what the text is or what happened to it, not how it looks. */
const NOT_STYLING = new Set(['link', 'comment', 'insertion', 'deletion', 'formatChange']);

export const isStyling = (mark: string) => !NOT_STYLING.has(mark);
