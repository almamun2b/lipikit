import { keysLabel } from '@lipikit/core';

const en = {
  'node.inlineMath': 'Formula',
  'node.blockMath': 'Formula on its own line',
  'math.inline': 'Formula',
  'math.block': 'Formula on its own line',
  'math.add': 'Add formula',
  'math.change': 'Change formula',
  'math.latex': 'Formula in LaTeX',
  'math.hint': `Such as E = mc^2 or \\frac{a}{b}. ${keysLabel('Mod+Enter')} adds it.`,
  'math.empty': 'Write a formula first.',
};

const bn: Record<keyof typeof en, string> = {
  'node.inlineMath': 'সূত্র',
  'node.blockMath': 'আলাদা লাইনে সূত্র',
  'math.inline': 'সূত্র',
  'math.block': 'আলাদা লাইনে সূত্র',
  'math.add': 'সূত্র যোগ করুন',
  'math.change': 'সূত্র বদলান',
  'math.latex': 'LaTeX-এ সূত্র',
  'math.hint': `যেমন E = mc^2 বা \\frac{a}{b}। ${keysLabel('Mod+Enter')} চাপলে যোগ হয়।`,
  'math.empty': 'আগে একটি সূত্র লিখুন।',
};

export const messages = { en, bn };
