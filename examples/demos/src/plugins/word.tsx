import { word } from '@lipikit/plugin-docx';
import { LipikitEditor } from 'lipikit';

const plugins = [word({ size: 'A4', footer: '{page} / {pages}', fileName: 'report.docx' })];

export function WordEditor() {
  return (
    <LipikitEditor
      label="Report"
      plugins={plugins}
      toolbar="block | bold italic | table | word"
      defaultValue="<h1>Report</h1><p>Download this as a Word file, or open one of yours.</p>"
    />
  );
}
