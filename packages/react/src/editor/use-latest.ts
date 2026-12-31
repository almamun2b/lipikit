import { useRef, type RefObject } from 'react';

/** Reads the newest value from a callback that is made once. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
