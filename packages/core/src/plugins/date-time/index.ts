import { dateFormat } from '../../i18n';
import { definePlugin } from '../../kernel/define';

export const DATE_FORMATS: readonly Intl.DateTimeFormatOptions[] = [
  { dateStyle: 'medium' },
  { dateStyle: 'long' },
  { dateStyle: 'full' },
  { timeStyle: 'short' },
  { dateStyle: 'medium', timeStyle: 'short' },
];

export interface DateTimeOptions {
  /** The choices behind the tool, as `Intl.DateTimeFormat` options. */
  formats?: readonly Intl.DateTimeFormatOptions[];
}

/**
 * The tool that writes today's date or the time. Give it as a plugin to offer your own formats:
 * `plugins={[dateTime({ formats: [{ year: 'numeric' }] })]}`.
 */
export const dateTime = ({ formats = DATE_FORMATS }: DateTimeOptions = {}) =>
  definePlugin({
    name: 'dateTime',
    tools: [
      {
        id: 'date',
        label: 'tool.date',
        icon: 'calendar',
        group: 'insert',
        section: 'insert',
        listOnly: true,
        options: ({ editor, locale }) => {
          const now = new Date();
          return formats.map((format, i) => {
            const text = dateFormat(locale, format).format(now);
            return {
              id: String(i),
              label: text,
              run: () => {
                editor.chain().focus().insertContent({ type: 'text', text }).run();
              },
            };
          });
        },
      },
    ],
  });

export const dateTimePlugin = dateTime();
