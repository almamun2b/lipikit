import { definePlugin, LipikitEditor, type LipikitEditorProps } from 'lipikit';

import './07-status-item.css';

const LIMIT = 160;

/** Plain DOM, so it works in every framework. */
const summaryLength = definePlugin({
  name: 'summaryLength',
  status: [
    {
      name: 'summaryLength',
      mount: (element, { editor }) => {
        const draw = () => {
          const left = LIMIT - editor.getText().length;
          element.textContent = left < 0 ? `${-left} too many` : `${left} left`;
          element.classList.toggle('too-long', left < 0);
        };
        draw();
        editor.on('update', draw);
        return () => editor.off('update', draw);
      },
    },
  ],
});

export function StatusItemExample(props: LipikitEditorProps) {
  return (
    <LipikitEditor
      label="Summary"
      plugins={[summaryLength]}
      toolbar="bold italic"
      statusBar="words summaryLength"
      defaultValue="<p>A short summary for search engines.</p>"
      {...props}
    />
  );
}
