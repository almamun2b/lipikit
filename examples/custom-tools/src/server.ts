import { createSanitizer } from 'lipikit/server';

import { allowProductCard } from './recipes/06-product-card/server';

/**
 * Runs on your server, on everything a browser sends, before it is stored. A plugin that writes
 * markup of its own says here what of it is allowed.
 */
export const clean = createSanitizer({
  extend: (options) =>
    allowProductCard({ ...options, allowedTags: [...(options.allowedTags || []), 'kbd'] }),
});
