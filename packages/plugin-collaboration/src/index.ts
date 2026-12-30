import {
  definePlugin,
  type CommentStore,
  type CommentThread,
  type LipikitPlugin,
} from '@lipikit/core';
import { Extension, type Content } from '@tiptap/core';
import { Collaboration } from '@tiptap/extension-collaboration';
import { CollaborationCaret } from '@tiptap/extension-collaboration-caret';
import * as Y from 'yjs';

import { people } from './people';

/** The part of a Yjs provider (y-websocket, Hocuspocus, y-webrtc, …) that is used. */
export interface CollaborationProvider {
  /** Who is here and where their cursors are. */
  awareness?: unknown;
  /** Whether the text has arrived from the others. */
  synced?: boolean;
  isSynced?: boolean;
  /** `connected`, `connecting` or `disconnected`; also said by its `status` event. */
  status?: unknown;
  on?: (event: string, callback: (state?: unknown) => void) => void;
  off?: (event: string, callback: (state?: unknown) => void) => void;
}

export interface CollaborationOptions {
  /** The shared Yjs document. */
  document: Y.Doc;
  /** What carries its changes to the others. */
  provider?: CollaborationProvider;
  /** The name of this text in the document, which can hold several. */
  field?: string;
  /** Shown by your cursor to the others. */
  user?: { name: string; color?: string };
  /**
   * The text of a document nobody has written in yet, added once. When several people can open a
   * new document at the same moment, fill it on your server instead.
   */
  initialContent?: Content;
}

/** What the providers call the moment the text has arrived. */
const SYNCED = ['synced', 'sync'];

// Cursor colours must be written as #rrggbb.
const COLORS = ['#b91c1c', '#b93c0a', '#854d0e', '#166534', '#1d4ed8', '#7e22ce', '#be185d'];

const colorFor = (name: string) =>
  COLORS[[...name].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % COLORS.length]!;

/**
 * Several people writing one text at the same time:
 * `plugins={[collaboration({ document, provider, user: { name } })]}`. The text comes from the
 * shared document, so `value` is not used, and undo takes back only your own changes.
 */
export function collaboration({
  document,
  provider,
  field = 'content',
  user,
  initialContent,
}: CollaborationOptions): LipikitPlugin {
  const Seed = Extension.create<object, { stop: () => void }>({
    name: 'collaborationSeed',
    addStorage: () => ({ stop: () => undefined }),
    onCreate() {
      if (!initialContent) return;
      const { editor } = this;
      const written = document.getMap('lipikit');
      const seed = () => {
        // After the shared text has been put in the view.
        setTimeout(() => {
          if (editor.isDestroyed || written.get(`seeded:${field}`) || !editor.isEmpty) return;
          written.set(`seeded:${field}`, true);
          // Not a step of yours to take back.
          editor.chain().setMeta('addToHistory', false).setContent(initialContent).run();
        });
      };
      if (!provider?.on || provider.synced || provider.isSynced) seed();
      else {
        const arrived = (state?: unknown) => {
          if (state !== false) seed();
        };
        for (const event of SYNCED) provider.on(event, arrived);
        this.storage.stop = () => {
          for (const event of SYNCED) provider.off?.(event, arrived);
        };
      }
    },
    onDestroy() {
      this.storage.stop();
    },
  });

  return definePlugin({
    name: 'collaboration',
    key: `${document.guid}:${document.clientID}:${field}`,
    shared: true,
    ...(provider ? { status: [people(provider)] } : {}),
    messages: {
      en: {
        'collab.here': 'People here',
        'collab.you': '{name} (you)',
        'collab.connected': 'Connected',
        'collab.connecting': 'Connecting…',
        'collab.disconnected': 'Offline: your changes are sent when you are back',
      },
      bn: {
        'collab.here': 'এখানে যারা আছেন',
        'collab.you': '{name} (আপনি)',
        'collab.connected': 'সংযুক্ত',
        'collab.connecting': 'সংযোগ হচ্ছে…',
        'collab.disconnected': 'অফলাইন: সংযোগ ফিরলে আপনার বদল পাঠানো হবে',
      },
    },
    extensions: () => [
      Collaboration.configure({ document, field }),
      ...(provider?.awareness
        ? [
            CollaborationCaret.configure({
              provider,
              user: {
                name: user?.name ?? '?',
                color: user?.color ?? colorFor(user?.name ?? String(document.clientID)),
              },
            }),
          ]
        : []),
      Seed,
    ],
  });
}

const threadOf = (id: string, shared: Y.Map<unknown>): CommentThread => ({
  id,
  quote: String(shared.get('quote') ?? ''),
  resolved: Boolean(shared.get('resolved')),
  comments: (shared.get('comments') as Y.Array<CommentThread['comments'][number]>).toArray(),
});

/**
 * Comment threads kept in the shared document, for `comments({ store })` of the comments plugin.
 * Replies written at the same time are all kept.
 */
export function sharedCommentStore(document: Y.Doc, field = 'comments'): CommentStore {
  const threads = document.getMap<Y.Map<unknown>>(field);
  return {
    list: () => [...threads.entries()].map(([id, thread]) => threadOf(id, thread)),
    create: ({ id, quote, resolved, comments }) => {
      const thread = new Y.Map<unknown>();
      thread.set('quote', quote);
      thread.set('resolved', resolved);
      thread.set('comments', Y.Array.from(comments));
      threads.set(id, thread);
    },
    reply: (id, comment) => {
      (threads.get(id)?.get('comments') as Y.Array<unknown> | undefined)?.push([comment]);
    },
    setResolved: (id, resolved) => {
      threads.get(id)?.set('resolved', resolved);
    },
    remove: (id) => {
      threads.delete(id);
    },
    subscribe: (onChange) => {
      threads.observeDeep(onChange);
      return () => {
        threads.unobserveDeep(onChange);
      };
    },
  };
}
