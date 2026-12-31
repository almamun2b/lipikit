const made = new Map<string, Intl.DateTimeFormat>();

/**
 * `Intl.DateTimeFormat` for the locale of an editor. That can have any name of your own, which `Intl`
 * refuses by throwing: such a one is written as English.
 */
export function dateFormat(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale} ${JSON.stringify(options)}`;
  let format = made.get(key);
  if (!format) {
    try {
      format = new Intl.DateTimeFormat(locale.replaceAll('_', '-'), options);
    } catch {
      format = new Intl.DateTimeFormat('en', options);
    }
    made.set(key, format);
  }
  return format;
}
