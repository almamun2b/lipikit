import type { CommentStore, CommentThread } from '@lipikit/core';

/** Threads kept only while the page is open; for trying comments out and for tests. */
export function memoryCommentStore(initial: readonly CommentThread[] = []): CommentStore {
  const threads = new Map(initial.map((thread) => [thread.id, thread]));
  const change = (id: string, next: (thread: CommentThread) => CommentThread) => {
    const thread = threads.get(id);
    if (thread) threads.set(id, next(thread));
  };
  return {
    list: () => [...threads.values()],
    create: (thread) => {
      threads.set(thread.id, thread);
    },
    reply: (id, comment) => {
      change(id, (thread) => ({ ...thread, comments: [...thread.comments, comment] }));
    },
    setResolved: (id, resolved) => {
      change(id, (thread) => ({ ...thread, resolved }));
    },
    remove: (id) => {
      threads.delete(id);
    },
  };
}
