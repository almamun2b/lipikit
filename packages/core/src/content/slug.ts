/**
 * An id made of a heading's words. Letters of any language stay, with the marks vowels are
 * written as (Bengali among them). The editor and the server make the same one.
 */
export const slugOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\u200c\u200d]+/gu, '-')
    .replace(/^-+|-+$/g, '');

/** `base`, or `base-2`, `base-3`… whichever is not taken yet; it is taken from then on. */
export function uniqueId(base: string, taken: Set<string>) {
  let id = base || 'section';
  for (let n = 2; taken.has(id); n += 1) id = `${base || 'section'}-${n}`;
  taken.add(id);
  return id;
}

/** A name that may be linked to with `#name`. */
export const ANCHOR_NAME = /^[A-Za-z][\w-]{0,63}$/;
