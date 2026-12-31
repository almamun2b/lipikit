import { storedHTML, storedJSON, type RichDoc } from '@lipikit/core';
import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { createSuggestionStore } from '../suggest/suggestion-store';
import { SuggestionMenu } from '../suggest/SuggestionMenu';
import { Button } from '../ui/button';

import { LipikitContext, type LipikitContextValue } from './context';
import { sendFilesFirst } from './files-first';
import { keyHandlers } from './key-handlers';
import { rootStyle } from './root-style';
import { backgroundsOf } from './theme';
import type { LipikitRootProps } from './types';
import { useAutosave } from './use-autosave';
import { useFullscreen } from './use-fullscreen';
import { useKit } from './use-kit';
import { useLatest } from './use-latest';
import { useLeaveWarning } from './use-leave-warning';
import { useLinkClicks } from './use-link-clicks';
import { useTextEditor } from './use-text-editor';
import { useUiState } from './use-ui-state';

const NOTHING = {};

/** Holds one editor and everything its parts share. Put the parts you want inside. */
export function LipikitRoot(props: LipikitRootProps) {
  const {
    editable = true,
    name,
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
  const { storage } = kit.adapters;

  const [suggestions] = useState(createSuggestionStore);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const ui = useUiState(storage);
  const { flags, toggle, toast } = ui;

  const replaced = useRef(() => undefined as void);
  const { editor, html, setHtml } = useTextEditor(props, {
    kit,
    label,
    suggestions,
    bridge: ui.bridge,
    spellcheck: flags.spellcheck,
    onReplaced: () => {
      replaced.current();
    },
  });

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
  }, [named, root, editor, content, setHtml]);

  useFullscreen(root, flags.fullscreen);
  useLinkClicks(editor, content, editable);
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
        if (kit.shared) {
          console.warn(
            'Lipikit: a shared text is changed in its shared document, not from outside.',
          );
          return;
        }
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
    [editor, content, kit, t, clearDraft, markSaved, setHtml],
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

  const { onEscape, onKeyDown } = keyHandlers(kit, editor, flags.fullscreen, toggleFullscreen);

  const cx: LipikitContextValue['cx'] = (...names) =>
    names.filter((name) => name && !(unstyled && name.startsWith('lipikit-'))).join(' ');
  const part: LipikitContextValue['part'] = (partName, ...extra) => ({
    className: [cx(`lipikit-${partName}`, ...extra), classNames[partName]]
      .filter(Boolean)
      .join(' '),
    'data-part': partName,
  });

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
        readBackgrounds: () => theme.backgrounds ?? backgroundsOf(root),
        rootElement: root,
        scroller,
        setScroller,
        dialog: ui.dialog,
        openDialog: ui.openDialog,
        closeDialog: () => {
          ui.closeDialog();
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
        notify: ui.notify,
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
      style={{ ...rootStyle(theme, t), ...style }}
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
              <Button icon="close" label={t('dialog.close')} onClick={ui.closeToast} />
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
