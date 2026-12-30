import type { Adapters } from '../kernel/types';

/** A per-user preference: kept by your `storage` adapter, else in this browser. */
export function readPreference(storage: Adapters['storage'], key: string): string | null {
  try {
    return storage ? storage.get(key) : localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePreference(storage: Adapters['storage'], key: string, value: string): void {
  try {
    if (storage) storage.set(key, value);
    else localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse to store it: it then lasts until the page is left.
  }
}
