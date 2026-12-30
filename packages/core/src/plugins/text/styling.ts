const NOT_STYLING = new Set(['link', 'comment', 'insertion', 'deletion', 'formatChange']);

export const isStyling = (mark: string) => !NOT_STYLING.has(mark);
