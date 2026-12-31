import { createSanitizer } from 'lipikit/server';

/** What a browser sends is never trusted: this runs before anything is stored. */
export const clean = createSanitizer({
  extend: (options) => {
    const { div = [], ...rest } = options.allowedClasses ?? {};
    return {
      ...options,
      allowedClasses: { ...rest, div: [...(Array.isArray(div) ? div : []), 'cta'] },
    };
  },
});
