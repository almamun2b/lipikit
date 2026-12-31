import { LipikitEditor } from 'lipikit';

export function RightToLeftEditor() {
  return (
    <LipikitEditor
      dir="rtl"
      lang="ar"
      label="Text"
      toolbar="block | bold italic | bulletList | ltr rtl"
      defaultValue="<h2>مرحبا</h2><p>يبدأ النص والأزرار من اليمين.</p>"
    />
  );
}
