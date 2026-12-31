import { LipikitEditor } from 'lipikit';

/** On a page with `<html dir="rtl">` you need no `div`: the buttons follow the page. */
export function RightToLeftEditor() {
  return (
    <div dir="rtl" lang="ar">
      <LipikitEditor
        dir="rtl"
        lang="ar"
        label="Text"
        toolbar="block | bold italic | bulletList | ltr rtl"
        defaultValue="<h2>مرحبا</h2><p>يبدأ النص والأزرار من اليمين.</p>"
      />
    </div>
  );
}
