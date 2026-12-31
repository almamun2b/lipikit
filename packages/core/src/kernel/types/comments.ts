/** One remark in a thread. */
export interface CommentEntry {
  id: string;
  author: string;
  text: string;
  /** ISO 8601. */
  createdAt: string;
}

/** A conversation about a piece of the text, which carries the thread's id. */
export interface CommentThread {
  id: string;
  /** The words that were commented on. */
  quote: string;
  resolved: boolean;
  comments: CommentEntry[];
}

/** Where the threads are kept: your API, or a shared document. */
export interface CommentStore {
  list: () => CommentThread[] | Promise<CommentThread[]>;
  create: (thread: CommentThread) => void | Promise<void>;
  reply: (threadId: string, comment: CommentEntry) => void | Promise<void>;
  setResolved: (threadId: string, resolved: boolean) => void | Promise<void>;
  remove: (threadId: string) => void | Promise<void>;
  /** Calls back when others change the threads; returns how to stop. */
  subscribe?: (onChange: () => void) => () => void;
}
