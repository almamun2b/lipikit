import { useLipikit } from '../editor/context';

export function CodeLanguage() {
  const { editor, kit, t, cx } = useLipikit();
  const value = String(editor.getAttributes('codeBlock').language ?? '');
  const known = kit.content.codeLanguages.some((language) => language.value === value);
  return (
    <select
      className={cx('lipikit-native-select')}
      aria-label={t('code.language')}
      value={value}
      onChange={(event) => {
        editor
          .chain()
          .focus()
          .updateAttributes('codeBlock', { language: event.target.value || null })
          .run();
      }}
    >
      <option value="">{t('code.plain')}</option>
      {kit.content.codeLanguages.map((language) => (
        <option key={language.value} value={language.value}>
          {language.label}
        </option>
      ))}
      {value && !known ? <option value={value}>{value}</option> : null}
    </select>
  );
}
