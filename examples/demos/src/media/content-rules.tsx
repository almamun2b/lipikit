import { LipikitEditor } from 'lipikit';
import { themeSwatches, type ContentConfig, type DeepPartial } from 'lipikit/core';

/** What a text may hold. Give your server the same object, and both agree. */
const content: DeepPartial<ContentConfig> = {
  headingLevels: [2, 3],
  fontSize: { min: 14, max: 32, presets: [14, 16, 20, 24, 32] },
  textColors: [...themeSwatches('ink'), { name: 'Brand', value: '#e11d48' }],
  customColors: false,
  link: { protocols: ['https'] },
};

export function ContentRules() {
  return (
    <LipikitEditor
      label="Body"
      toolbar="block fontSize | bold italic color | link"
      content={content}
      defaultValue="<h2>Two heading levels</h2><p>Five sizes, your brand colour, and only safe links.</p>"
    />
  );
}
