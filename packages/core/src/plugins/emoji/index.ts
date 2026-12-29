import { definePlugin } from '../../kernel/define';
import { suggestionExtension } from '../../kernel/suggest';
import { loadSymbols, rememberSymbol, searchSymbols, type SymbolItem } from '../document/symbols';

const SHOWN = 8;

/** Typing ":" and two letters of a name lists the emoji that match: ":smi" → 😄. */
export const emojiSuggestPlugin = definePlugin({
  name: 'emojiSuggest',
  extensions: ({ ui, t, adapters }) => [
    suggestionExtension<SymbolItem>({
      name: 'emojiSuggestion',
      char: ':',
      ui,
      label: t('tool.emoji'),
      minQuery: 2,
      items: async (query) => searchSymbols(await loadSymbols.emoji(), query).slice(0, SHOWN),
      toItem: ({ char, label }) => ({ id: char, label, sample: char }),
      insert: (editor, range, item) => {
        editor.chain().focus().insertContentAt(range, { type: 'text', text: item.char }).run();
        rememberSymbol(adapters.storage, 'emoji', item.char);
      },
    }),
  ],
});
