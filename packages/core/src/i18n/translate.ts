export type Messages = Readonly<Record<string, string>>;
/** Messages by locale, for example `{ en: {…}, bn: {…} }`. */
export type MessageCatalog = Readonly<Record<string, Messages>>;

export type Translate = (key: string, params?: Record<string, string | number>) => string;

const fill = (text: string, params?: Record<string, string | number>) =>
  params
    ? text.replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole))
    : text;

/**
 * Looks a key up in the locale, then its language (`bn-BD` → `bn`), then English. A key that
 * is in no catalogue is returned as written, so a plain label works as a key.
 */
export function createTranslator(locale: string, catalogs: readonly MessageCatalog[]): Translate {
  const language = locale.split('-')[0] ?? locale;
  const order = [...new Set([locale, language, 'en'])];
  const merged: Record<string, string> = {};
  // Least wanted first, so what is better overwrites it.
  for (const name of [...order].reverse())
    for (const catalog of catalogs) Object.assign(merged, catalog[name]);
  return (key, params) => fill(merged[key] ?? key, params);
}
