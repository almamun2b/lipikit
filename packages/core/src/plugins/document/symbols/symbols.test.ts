import { afterEach, describe, expect, it, vi } from 'vitest';

import { bn, en } from '../../../i18n';

import { codeOf, loadSymbols, recentSymbols, rememberSymbol, searchSymbols } from '.';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('characters and emoji', () => {
  it('are searched by every word, the closest name first', async () => {
    const emoji = await loadSymbols.emoji();
    expect(searchSymbols(emoji, 'rocket')[0]?.label).toBe('rocket');
    expect(searchSymbols(emoji, '  ')).toEqual([]);
    expect(searchSymbols(emoji, '🚀')[0]?.label).toBe('rocket');
    expect(codeOf('৳')).toBe('U+09F3');
  });

  it('finds symbols by their words', async () => {
    const groups = await loadSymbols.characters();
    expect(searchSymbols(groups, 'euro').map((item) => item.char)).toContain('€');
    expect(codeOf('€')).toBe('U+20AC');
    expect((await loadSymbols.emoji()).length).toBeGreaterThan(5);
  });

  it('remembers the ones used lately, newest first and once', () => {
    rememberSymbol(undefined, 'emoji', 'a');
    rememberSymbol(undefined, 'emoji', 'b');
    rememberSymbol(undefined, 'emoji', 'a');
    expect(recentSymbols(undefined, 'emoji')).toEqual(['a', 'b']);
    expect(recentSymbols(undefined, 'characters')).toEqual([]);
  });

  it('keeps them in your storage, and lives with one that fails', () => {
    const kept = new Map<string, string>();
    const storage = {
      get: (key: string) => kept.get(key) ?? null,
      set: (key: string, value: string) => void kept.set(key, value),
    };
    rememberSymbol(storage, 'characters', '€');
    expect(recentSymbols(storage, 'characters')).toEqual(['€']);
    expect(localStorage.length).toBe(0);
    const broken = {
      get: () => 'not json',
      set: () => {
        throw new Error('full');
      },
    };
    expect(recentSymbols(broken, 'emoji')).toEqual([]);
    expect(() => {
      rememberSymbol(broken, 'emoji', 'x');
    }).not.toThrow();
  });
  it('names every kind in both languages', async () => {
    for (const load of Object.values(loadSymbols))
      for (const { name } of await load()) {
        expect(en[name as keyof typeof en], name).toBeTruthy();
        expect(bn[name as keyof typeof bn], name).toBeTruthy();
      }
  });
});
