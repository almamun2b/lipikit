export type Messages = Readonly<Record<string, string>>;
/** Messages by locale, for example `{ en: {…}, bn: {…} }`. */
export type MessageCatalog = Readonly<Record<string, Messages>>;

export type Translate = (key: string, params?: Record<string, string | number>) => string;

/** Writes numbers as the language does: 1,234 or ১,২৩৪. */
function numbersOf(locale: string): (value: number) => string {
  try {
    const format = new Intl.NumberFormat(locale);
    return (value) => format.format(value);
  } catch {
    // A locale can have any name of your own.
    return String;
  }
}

/**
 * Looks a key up in the locale, then its language (`bn-BD` → `bn`), then English. A key that
 * is in no catalogue is returned as written, so a plain label works as a key.
 */
export function createTranslator(locale: string, catalogs: readonly MessageCatalog[]): Translate {
  const language = locale.split('-')[0] ?? locale;
  const order = [...new Set([locale, language, 'en'])];
  const merged: Record<string, string> = {};
  for (const name of [...order].reverse())
    for (const catalog of catalogs) Object.assign(merged, catalog[name]);
  const number = numbersOf(locale);
  return (key, params) => {
    const text = merged[key] ?? key;
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
      const value = params[name] ?? whole;
      return typeof value === 'number' ? number(value) : value;
    });
  };
}
