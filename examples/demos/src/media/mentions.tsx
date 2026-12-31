import { LipikitEditor, type Adapters, type MentionItem } from 'lipikit';

const PEOPLE: MentionItem[] = [
  { id: 'u1', label: 'Rahima Khatun', detail: 'Editor' },
  { id: 'u2', label: 'Kamal Hossain', detail: 'Writer' },
];
const TOPICS: MentionItem[] = [
  { id: 't1', label: 'travel' },
  { id: 't2', label: 'food' },
];

const matching = (items: MentionItem[]) => async (query: string) =>
  items.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()));

// Yours asks a server, and gives the `signal` it gets to `fetch`.
const adapters: Adapters = {
  mentions: [
    { char: '@', search: matching(PEOPLE) },
    { char: '#', search: matching(TOPICS) },
  ],
};

export function MentionsEditor() {
  return (
    <LipikitEditor
      preset="minimal"
      label="Comment"
      adapters={adapters}
      defaultValue="<p>Type @ for a person or # for a topic.</p>"
    />
  );
}
