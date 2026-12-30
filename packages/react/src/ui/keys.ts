import type { KeyboardEvent } from 'react';

/**
 * Whether Enter was pressed to send a field. While a word is being composed (Bangla, Japanese,
 * Chinese and other input methods) Enter only accepts the word; Safari reports that press as key
 * code 229 after the composition has ended.
 */
export const isEnter = ({ key, nativeEvent }: KeyboardEvent) =>
  key === 'Enter' && !nativeEvent.isComposing && nativeEvent.keyCode !== 229;
