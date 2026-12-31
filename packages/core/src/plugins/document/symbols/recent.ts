import { readPreference, writePreference } from '../../../storage/preferences';
import type { Adapters } from '../../../kernel/types';

import type { SymbolKind } from './index';

const KEEP = 24;
const keyOf = (kind: SymbolKind) => `lipikit:recent-${kind}`;

/** The characters or emoji used lately, newest first. */
export function recentSymbols(storage: Adapters['storage'], kind: SymbolKind): string[] {
  try {
    const stored: unknown = JSON.parse(readPreference(storage, keyOf(kind)) ?? '[]');
    return Array.isArray(stored) ? stored.filter((char) => typeof char === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberSymbol(storage: Adapters['storage'], kind: SymbolKind, char: string) {
  const next = [char, ...recentSymbols(storage, kind).filter((other) => other !== char)];
  writePreference(storage, keyOf(kind), JSON.stringify(next.slice(0, KEEP)));
}
