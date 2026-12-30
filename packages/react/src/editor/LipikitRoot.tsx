import {
  connectUi,
  createKit,
  handOver,
  isPainting,
  isSafeHref,
  storedHTML,
  storedJSON,
  type Adapters,
  type Editor,
  type LipikitOptions,
  type OwnToolOption,
  type RichDoc,
  type UiBridge,
  type UiFlag,
  readPreference,
  writePreference,
} from '@lipikit/core';
import { useEditor } from '@tiptap/react';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { flushSync } from 'react-dom';

import { createSuggestionStore } from '../suggest/suggestion-store';
import { SuggestionMenu } from '../suggest/SuggestionMenu';
import { Button } from '../ui/button';

import {
  DEFAULT_BACKGROUNDS,
  LipikitContext,
  type DialogRequest,
  type LipikitContextValue,
} from './context';
import type { LipikitRootProps } from './types';
import { sendFilesFirst } from './files-first';
import { openLink } from './open-link';
import { useLeaveWarning } from './use-leave-warning';
import { useAutosave } from './use-autosave';
import { useFullscreen } from './use-fullscreen';

const SPELLING = 'lipikit:spellcheck';
const TOAST_MS = 6000;
const NOTHING = {};
const RADII: Readonly<Record<string, string>> = {
  none: '0px',
  sm: 'var(--lipikit-radius-sm)',
  md: 'var(--lipikit-radius-md)',
  lg: 'var(--lipikit-radius-lg)',
};

function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/**
 * The options are read once per editor; only a change of what is listed here makes a new one.
 * Adapters are wrapped, so new functions on every render don't.
 */
function useKit(options: LipikitOptions) {
  const latest = useLatest(options.adapters);
  const ownOptions = useLatest(options.toolOptions);
  const has = options.adapters;
  const sources = has?.mentions ? [has.mentions].flat() : [];
  const key = JSON.stringify([
    options.preset,
    options.toolbar,
    options.moreMenu,
    options.exclude,
    options.shortcuts,
    options.locale,
    options.messages,
    options.content,
    options.placeholder,
    options.statusBar,
    options.menubar,
    options.contextMenu,
    sources.map((source) => source.char ?? '@'),
    options.plugins?.map((plugin) => [plugin.name, plugin.key]),
    options.extensions?.map((extension) => extension.name),
    Boolean(has?.media?.upload),
    Boolean(has?.media?.pick),
    has?.media?.uploadOn,
    has?.media?.sources,
    options.toolOptions,
    Boolean(has?.preview),
  ]);
  return useMemo(() => {
    const media = has?.media;
    const adapters: Adapters = {
      ...(media
        ? {
            media: {
              ...(media.uploadOn ? { uploadOn: media.uploadOn } : {}),
              ...(media.sources ? { sources: media.sources } : {}),
              ...(media.upload
                ? { upload: (file, how) => latest.current!.media!.upload!(file, how) }
                : {}),
              ...(media.pick ? { pick: (kind) => latest.current!.media!.pick!(kind) } : {}),
            },
          }
        : {}),
      ...(has?.preview ? { preview: (html) => latest.current!.preview!(html) } : {}),
      ...(has?.storage ? { storage: has.storage } : {}),
      ...(sources.length
        ? {
            mentions: sources.map((source, i) => ({
              ...(source.char ? { char: source.char } : {}),
              search: (query, how) => [latest.current!.mentions!].flat()[i]!.search(query, how),
            })),
          }
        : {}),
    };
    const toolOptions = Object.fromEntries(
      Object.entries(options.toolOptions ?? {}).map(([id, list]) => {
        const now = (at: number) => ownOptions.current?.[id]?.[at];
        return [
          id,
          list.map((option, at): OwnToolOption => ({
            ...option,
            isDisabled: (context) => now(at)?.isDisabled?.(context) ?? false,
            run: (context) => now(at)?.run(context),
          })),
        ];
      }),
    );
    return createKit({ ...options, adapters, toolOptions });
    // The key stands for every option.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** Holds one editor and everything its parts share. Put the parts you want inside. */
export function LipikitRoot(props: LipikitRootProps) {
  const {
    value,
    defaultValue,
    editable = true,
    autoFocus = false,
    id,
    name,
    dir,
    lang,
    invalid = false,
    theme = NOTHING as NonNullable<LipikitRootProps['theme']>,
    classNames = NOTHING as NonNullable<LipikitRootProps['classNames']>,
    icons = NOTHING as NonNullable<LipikitRootProps['icons']>,
    components = NOTHING as NonNullable<LipikitRootProps['components']>,
    unstyled = false,
    className,
    style,
    fallback,
    children,
    ref,
  } = props;
  const kit = useKit(props);
  const { t, content } = kit;
  const label = props.label ?? t('editor.label');
  const callbacks = useLatest(props);

  const [suggestions] = useState(createSuggestionStore);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: 'error' | 'info'; at: number }>();
  const { storage } = kit.adapters;
  const [flags, setFlags] = useState<Record<UiFlag, boolean>>(() => ({
    find: false,
    focus: false,
    fullscreen: false,
    spellcheck: readPreference(storage, SPELLING) !== 'off',
  }));
  const flagsRef = useRef(flags);
  const [html, setHtml] = useState('');

  const toggle = useCallback(
    (flag: UiFlag) => {
      const next = { ...flagsRef.current, [flag]: !flagsRef.current[flag] };
      // The focus mode is a full screen without the bars, and ends with it.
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

  // A new editor (another locale or preset) takes over the text of the old one.
  const previous = useRef<Editor | null>(null);
  /** What the last `onChange` said, so it coming back as `value` changes nothing. */
  const emitted = useRef<string | null>(null);
  const extensions = useMemo(
    () => kit.createExtensions({ suggestionMenu: suggestions.renderer }),
    [kit, suggestions],
  );

  const attributes = () => ({
    role: 'textbox',
    'aria-multiline': 'true',
    'aria-label': label,
    class: [unstyled ? '' : 'lipikit-content', classNames.content].filter(Boolean).join(' '),
    'data-part': 'content',
    ...(id ? { id } : {}),
    ...(dir ? { dir } : {}),
    ...(lang ? { lang } : {}),
    ...(invalid ? { 'aria-invalid': 'true' } : {}),
    ...(editable ? {} : { 'aria-readonly': 'true' }),
    ...(props['aria-describedby'] ? { 'aria-describedby': props['aria-describedby'] } : {}),
  });

  // What a new editor starts with, worked out once for each: not after every key.
  const initial = useMemo(
    () =>
      // A shared text comes from the shared document, never from here.
      kit.shared
        ? {}
        : {
            content:
              previous.current && !previous.current.isDestroyed
                ? handOver(previous.current)
                : (value ?? defaultValue ?? ''),
          },
    // Later values reach the editor through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kit],
  );

  const editor = useEditor(
    {
      extensions,
      ...initial,
      editable,
      autofocus: autoFocus,
      immediatelyRender: false,
      shouldRerenderOnTransaction: false,
      editorProps: { attributes: attributes() },
      onUpdate: ({ editor: current }) => {
        const { onChange, onChangeJSON, name: field, value: held } = callbacks.current;
        if (!onChange && !onChangeJSON && !field && held === undefined) return;
        const next = storedHTML(content, current);
        if (field) setHtml(next);
        const json = onChangeJSON ? storedJSON(content, current) : null;
        emitted.current = typeof held === 'object' ? JSON.stringify(json) : next;
        onChange?.(next, current);
        if (json) onChangeJSON?.(json, current);
      },
      onFocus: ({ editor: current }) => callbacks.current.onFocus?.(current),
      onBlur: ({ editor: current }) => callbacks.current.onBlur?.(current),
    },
    [kit],
  );

  if (editor && !editor.isDestroyed) {
    previous.current = editor;
    if (editor.storage.lipikit.bridge !== bridge) connectUi(editor, bridge);
  }

  useEffect(() => {
    if (!editor) return;
    callbacks.current.onReady?.(editor);
    setHtml(storedHTML(content, editor));
  }, [editor, content, callbacks]);

  const attributeKey = JSON.stringify(attributes());
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.setOptions({
      editorProps: {
        attributes: {
          ...(JSON.parse(attributeKey) as Record<string, string>),
          spellcheck: String(flags.spellcheck),
        },
      },
    });
  }, [editor, attributeKey, flags.spellcheck]);

  useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isEditable !== editable)
      editor.setEditable(editable, false);
  }, [editor, editable]);

  /** The text came from outside, so there is nothing of the author's to lose. */
  const replaced = useRef(() => undefined as void);
  const valueKey = typeof value === 'object' ? JSON.stringify(value) : value;
  useEffect(() => {
    if (!editor || editor.isDestroyed || valueKey === undefined || kit.shared) return;
    if (valueKey === emitted.current) return;
    const next = callbacks.current.value!;
    const current =
      typeof next === 'string'
        ? storedHTML(content, editor)
        : JSON.stringify(storedJSON(content, editor));
    if (current === valueKey) return;
    emitted.current = valueKey;
    editor.commands.setContent(next, { emitUpdate: false });
    setHtml(storedHTML(content, editor));
    replaced.current();
  }, [editor, valueKey, content, callbacks, kit]);

  useEffect(() => {
    // What went wrong stays until it is read.
    if (!toast || toast.kind === 'error') return;
    const timer = setTimeout(() => {
      setToast(undefined);
    }, TOAST_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [toast]);

  const named = Boolean(name);
  useEffect(() => {
    const form = named ? root?.closest('form') : null;
    if (!form || !editor) return;
    return sendFilesFirst(
      form,
      () => editor,
      () => {
        // The field has to hold the stored addresses before the form reads it.
        flushSync(() => {
          setHtml(storedHTML(content, editor));
        });
      },
    );
  }, [named, root, editor, content]);

  useFullscreen(root, flags.fullscreen);
  useEffect(() => {
    if (!editor || !editable) return;
    const element = editor.view.dom;
    const follow = (event: MouseEvent) => {
      if (!(event.ctrlKey || event.metaKey) || !(event.target instanceof Element)) return;
      const href = event.target.closest('a[href]')?.getAttribute('href');
      if (!href || !isSafeHref(content, href)) return;
      event.preventDefault();
      openLink(editor, href);
    };
    element.addEventListener('click', follow);
    return () => {
      element.removeEventListener('click', follow);
    };
  }, [editor, editable, content]);
  // A draft brought back into a shared text would be added to what others wrote.
  const autosave = useAutosave(editor, content, storage, kit.shared ? undefined : props.autosave);
  const clearDraft = useLatest(autosave.clear);
  const markSaved = useLeaveWarning(editor, content, props.warnOnLeave ?? false);
  useEffect(() => {
    replaced.current = markSaved;
  }, [markSaved]);
  const stored = autosave.state === 'saved' && Boolean(props.autosave?.save);
  useEffect(() => {
    if (stored) markSaved();
  }, [stored, markSaved]);
  useEffect(() => {
    if (!props.warnOnLeave) return;
    // On the window, after the page had its say: one that sends the text itself calls `markSaved`.
    const sent = (event: SubmitEvent) => {
      if (!event.defaultPrevented && event.target === root?.closest('form')) markSaved();
    };
    window.addEventListener('submit', sent);
    return () => {
      window.removeEventListener('submit', sent);
    };
  }, [root, props.warnOnLeave, markSaved]);

  useImperativeHandle(
    ref,
    () => ({
      editor,
      focus: () => editor?.commands.focus(),
      getHTML: () => (editor ? storedHTML(content, editor) : ''),
      getJSON: () => (editor ? storedJSON(content, editor) : null),
      setContent: (next: string | RichDoc) => {
        editor?.commands.setContent(next, { emitUpdate: false });
        if (editor) setHtml(storedHTML(content, editor));
        markSaved();
      },
      clearDraft: () => {
        clearDraft.current();
      },
      markSaved: () => {
        clearDraft.current();
        markSaved();
      },
      uploadPending: async () => {
        if (!editor) return { ok: false, error: t('file.closed') };
        const result = await editor.storage.lipikitMedia.uploadPending();
        return result.ok ? { ok: true, html: storedHTML(content, editor) } : result;
      },
    }),
    [editor, content, t, clearDraft, markSaved],
  );

  const toggleFullscreen = () => {
    toggle('fullscreen');
    requestAnimationFrame(() => {
      if (editor && !editor.isDestroyed) editor.commands.focus();
    });
  };

  useEffect(() => {
    if (!flags.focus || !editor) return;
    // The button that was pressed is gone, and the focus with it.
    const frame = requestAnimationFrame(() => {
      if (!editor.isDestroyed) editor.commands.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [flags.focus, editor]);

  // On the way down: the editor itself uses up every Escape it gets.
  const onEscape = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || !flags.fullscreen || !editor || isPainting(editor)) return;
    const { target, currentTarget } = event;
    // What is open on top of the text closes first.
    const busy =
      (target instanceof Element && target.closest('dialog, [role="search"]')) ||
      currentTarget.querySelector(
        'dialog[open], [data-part="popover"], [data-part="menu"], [data-part="suggestion-menu"]',
      );
    if (busy) return;
    event.preventDefault();
    event.stopPropagation();
    toggleFullscreen();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || !editor) return;
    // A window on top has keys of its own.
    if (event.target instanceof Element && event.target.closest('dialog')) return;
    if (event.altKey && event.key === 'F10') {
      const bar = event.currentTarget.querySelector('[data-part="toolbar"]');
      const first = bar?.querySelector<HTMLElement>('[tabindex="0"]');
      if (first) event.preventDefault();
      first?.focus();
      return;
    }
    const found = kit.toolForKey(event.nativeEvent);
    if (!found) return;
    const state = kit.toolState(found.id, editor);
    if (!state) return;
    event.preventDefault();
    const search = event.currentTarget.querySelector<HTMLElement>('[role="search"] input');
    // The find key goes to the open panel; it doesn't close it.
    if (found.id === 'find' && search) search.focus();
    else if (!state.disabled) state.run();
  };

  const cx: LipikitContextValue['cx'] = (...names) =>
    unstyled ? '' : names.filter(Boolean).join(' ');
  const part: LipikitContextValue['part'] = (partName, ...extra) => ({
    className: [cx(`lipikit-${partName}`, ...extra), classNames[partName]]
      .filter(Boolean)
      .join(' '),
    'data-part': partName,
  });

  const tokens = Object.fromEntries(
    Object.entries(theme.tokens ?? {}).map(([token, tokenValue]) => [
      `--lipikit-${token}`,
      tokenValue,
    ]),
  );
  const { radius } = theme;
  if (radius !== undefined) tokens['--lipikit-root-radius'] = RADII[radius] ?? radius;
  // The labels drawn by CSS over a file that is on its way.
  const [before = '', after = ''] = t('media.uploading', { percent: '|' }).split('|');
  const labels = {
    '--lipikit-label-not-stored': JSON.stringify(t('media.notStored')),
    '--lipikit-label-adding': JSON.stringify(t('media.adding')),
    '--lipikit-label-uploading-before': JSON.stringify(before),
    '--lipikit-label-uploading-after': JSON.stringify(after),
    '--lipikit-label-failed': JSON.stringify(t('media.couldNotAdd', { reason: '' })),
  };

  const context: LipikitContextValue | null = editor
    ? {
        editor,
        kit,
        label,
        t,
        autosave,
        part,
        cx,
        icons,
        components,
        backgrounds: theme.backgrounds ?? DEFAULT_BACKGROUNDS,
        rootElement: root,
        scroller,
        setScroller,
        dialog,
        openDialog,
        closeDialog: () => {
          setDialog(null);
          requestAnimationFrame(() => {
            if (!editor.isDestroyed) editor.view.focus();
          });
        },
        finding: flags.find,
        fullscreen: flags.fullscreen,
        focusMode: flags.focus,
        toggleFind: () => {
          toggle('find');
        },
        toggleFullscreen,
        notify,
        tool: (toolId) => kit.toolState(toolId, editor),
      }
    : null;

  return (
    <div
      ref={setRoot}
      {...part('root', className)}
      data-lipikit=""
      data-theme={theme.mode ?? 'inherit'}
      data-fullscreen={flags.fullscreen || undefined}
      data-focus-mode={flags.focus || undefined}
      data-inline={(props.inline && !flags.fullscreen) || undefined}
      data-contrast={theme.contrast ?? 'auto'}
      data-invalid={invalid || undefined}
      data-readonly={!editable || undefined}
      aria-busy={editor ? undefined : true}
      {...(flags.fullscreen
        ? { role: 'dialog', 'aria-modal': true, 'aria-label': t('editor.fullscreen', { label }) }
        : {})}
      style={{ ...labels, ...tokens, ...style } as CSSProperties}
      onKeyDownCapture={onEscape}
      onKeyDown={onKeyDown}
    >
      {context ? (
        <LipikitContext.Provider value={context}>
          {children}
          {flags.focus ? (
            <Button
              icon="minimize"
              label={t('focus.leave')}
              className={cx('lipikit-focus-leave')}
              onClick={toggleFullscreen}
            />
          ) : null}
          <SuggestionMenu store={suggestions} />
          {toast ? (
            <div
              key={toast.at}
              role={toast.kind === 'error' ? 'alert' : 'status'}
              data-kind={toast.kind}
              {...part('toast')}
            >
              <span>{toast.message}</span>
              <Button
                icon="close"
                label={t('dialog.close')}
                onClick={() => {
                  setToast(undefined);
                }}
              />
            </div>
          ) : null}
        </LipikitContext.Provider>
      ) : (
        (fallback ?? <div className={cx('lipikit-fallback')} />)
      )}
      {name ? <input type="hidden" name={name} value={html} /> : null}
    </div>
  );
}
