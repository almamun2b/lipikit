import { LipikitEditor } from 'lipikit';

export function OwnWords() {
  return (
    <LipikitEditor
      locale="fr"
      label="Texte"
      toolbar="bold italic underline | link"
      // A new language, or other words for one that is there. What is missing is said in English.
      messages={{
        fr: {
          'tool.bold': 'Gras',
          'tool.italic': 'Italique',
          'tool.underline': 'Souligné',
          'tool.link': 'Lien',
        },
      }}
      placeholder="Écrivez ici…"
    />
  );
}
