import { definePlugin, defineTool, LipikitEditor } from 'lipikit';
import type { FormRequest } from 'lipikit/core';

import type { DemoProps } from './demo';

/** The editor draws this window itself, so it works the same in Vue, plain HTML and React. */
const coupon = definePlugin({
  name: 'coupon',
  tools: [
    defineTool({
      id: 'coupon',
      label: 'Coupon',
      icon: 'coupon',
      section: 'insert',
      run: ({ editor, ui }) => {
        ui.openDialog('form', {
          title: 'Coupon',
          submitLabel: 'Insert',
          fields: [
            { name: 'code', label: 'Code', hint: 'Capital letters and numbers' },
            { name: 'percent', label: 'Percent off', value: '10' },
          ],
          validate: ({ code = '', percent = '' }) => {
            if (!/^[A-Z\d]{3,12}$/.test(code)) return 'The code needs 3 to 12 capitals or numbers.';
            return /^[1-9]\d?$/.test(percent) ? null : 'Give a percent from 1 to 99.';
          },
          onSubmit: ({ code = '', percent = '' }) => {
            editor.commands.insertContent([
              { type: 'text', text: 'Use ' },
              { type: 'text', text: code, marks: [{ type: 'bold' }] },
              { type: 'text', text: ` for ${percent}% off.` },
            ]);
          },
        } satisfies FormRequest);
      },
    }),
  ],
});

export function FormExample({ locale, onChange }: DemoProps) {
  return (
    <LipikitEditor
      label="Body"
      locale={locale}
      plugins={[coupon]}
      toolbar="bold italic | coupon"
      icons={{ coupon: <span aria-hidden="true">🎟️</span> }}
      defaultValue="<p></p>"
      onChange={onChange}
    />
  );
}
