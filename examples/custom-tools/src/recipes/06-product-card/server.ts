import type { SanitizerOptions } from 'lipikit/server';

/**
 * Lets the card through the sanitizer. Allow only the exact classes you write: with a
 * wider rule a browser could send any class of your site.
 */
export const allowProductCard: NonNullable<SanitizerOptions['extend']> = (options) => {
  const { div = [], span = [], ...rest } = options.allowedClasses ?? {};
  return {
    ...options,
    allowedClasses: {
      ...rest,
      div: [...(Array.isArray(div) ? div : []), 'product-card'],
      span: [...(Array.isArray(span) ? span : []), 'product-card-price'],
    },
  };
};
