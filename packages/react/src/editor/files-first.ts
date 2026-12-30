import type { Editor } from '@lipikit/core';

/**
 * Makes a form wait for the files of the editor: they are stored first, then the form is sent the
 * way it was going to be. When one can't be stored the form is not sent and the author is told why,
 * so no picture is missing from what was saved. Returns how to stop.
 *
 * An editor with a `name`, and `<lipikit-editor>`, do this by themselves.
 */
export function sendFilesFirst(
  form: HTMLFormElement,
  getEditor: () => Editor | null | undefined,
  onStored?: () => void,
): () => void {
  let state: 'idle' | 'storing' | 'sending' = 'idle';
  const onSubmit = (event: SubmitEvent) => {
    const editor = getEditor();
    if (state === 'sending' || !editor || editor.isDestroyed) return;
    if (state === 'idle' && !editor.view.dom.querySelector('[data-pending]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (state === 'storing') return;
    state = 'storing';
    const stored = editor.storage.lipikitMedia.uploadPending().catch((error: unknown) => ({
      ok: false as const,
      error: error instanceof Error ? error.message : String(error),
    }));
    void stored.then((result) => {
      state = 'idle';
      if (!result.ok) {
        editor.storage.lipikit.bridge.notify(result.error, 'error');
        return;
      }
      onStored?.();
      state = 'sending';
      try {
        form.requestSubmit(event.submitter);
      } finally {
        state = 'idle';
      }
    });
  };
  form.addEventListener('submit', onSubmit, { capture: true });
  return () => {
    form.removeEventListener('submit', onSubmit, { capture: true });
  };
}
