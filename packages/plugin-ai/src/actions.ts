/** One thing the assistant can be asked to do with the text. */
export interface AiAction {
  id: string;
  /** A message key, or the text itself. */
  label: string;
  /** What your model is told. */
  instruction: string;
  /** Writes after the text instead of replacing it. */
  append?: boolean;
}

export const AI_ACTIONS: readonly AiAction[] = [
  {
    id: 'improve',
    label: 'ai.improve',
    instruction: 'Improve the writing. Keep the meaning and the language.',
  },
  {
    id: 'fix',
    label: 'ai.fix',
    instruction: 'Correct spelling and grammar only. Keep the language.',
  },
  { id: 'shorter', label: 'ai.shorter', instruction: 'Make this shorter. Keep the language.' },
  {
    id: 'longer',
    label: 'ai.longer',
    instruction: 'Make this longer and more detailed. Keep the language.',
  },
  {
    id: 'summarize',
    label: 'ai.summarize',
    instruction: 'Summarize this in a few sentences, in its language.',
    append: true,
  },
  {
    id: 'continue',
    label: 'ai.continue',
    instruction: 'Continue this text in the same voice and language. Give only the new text.',
    append: true,
  },
  { id: 'english', label: 'ai.english', instruction: 'Translate this into English.' },
  { id: 'bangla', label: 'ai.bangla', instruction: 'Translate this into Bangla.' },
];
