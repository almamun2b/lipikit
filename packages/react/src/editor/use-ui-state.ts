import {
  readPreference,
  writePreference,
  type Adapters,
  type UiBridge,
  type UiFlag,
} from '@lipikit/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { DialogRequest } from './context';

const SPELLING = 'lipikit:spellcheck';
const TOAST_MS = 6000;

/** What is open or switched on around the text, and how a tool asks for it. */
export function useUiState(storage: Adapters['storage']) {
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: 'error' | 'info'; at: number }>();
  const [flags, setFlags] = useState<Record<UiFlag, boolean>>(() => ({
    find: false,
    focus: false,
    fullscreen: false,
    spellcheck: readPreference(storage, SPELLING) !== 'off',
  }));
  const flagsRef = useRef(flags);

  const toggle = useCallback(
    (flag: UiFlag) => {
      const next = { ...flagsRef.current, [flag]: !flagsRef.current[flag] };
      if (flag === 'focus') next.fullscreen = next.focus;
      else if (flag === 'fullscreen') next.focus = false;
      flagsRef.current = next;
      if (flag === 'spellcheck') writePreference(storage, SPELLING, next.spellcheck ? 'on' : 'off');
      setFlags(next);
    },
    [storage],
  );
  const notify = useCallback((message: string, kind: 'error' | 'info') => {
    setToast({ message, kind, at: Date.now() });
  }, []);
  const openDialog = useCallback((dialogName: string, data?: unknown) => {
    setDialog({ name: dialogName, data });
  }, []);
  const bridge = useMemo<UiBridge>(
    () => ({ openDialog, notify, toggle, isOn: (flag) => flagsRef.current[flag] }),
    [openDialog, notify, toggle],
  );

  useEffect(() => {
    if (!toast || toast.kind === 'error') return;
    const timer = setTimeout(() => {
      setToast(undefined);
    }, TOAST_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [toast]);

  return {
    bridge,
    flags,
    toggle,
    notify,
    dialog,
    openDialog,
    closeDialog: useCallback(() => {
      setDialog(null);
    }, []),
    toast,
    closeToast: useCallback(() => {
      setToast(undefined);
    }, []),
  };
}
