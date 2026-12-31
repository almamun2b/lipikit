import {
  connectUi,
  handOver,
  storedHTML,
  storedJSON,
  type Editor,
  type Kit,
  type UiBridge,
} from '@lipikit/core';
import { useEditor } from '@tiptap/react';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { SuggestionStore } from '../suggest/suggestion-store';

import type { LipikitRootProps } from './types';
import { useLatest } from './use-latest';

interface TextEditorOptions {
  kit: Kit;
  label: string;
  bridge: UiBridge;
  suggestions: SuggestionStore;
  spellcheck: boolean;
  /** Called after a new `value` has replaced the text. */
  onReplaced: () => void;
}

/** Makes the editor of a kit and keeps it in step with `value`, `editable` and the attributes. */
export function useTextEditor(
  props: LipikitRootProps,
  { kit, label, bridge, suggestions, spellcheck, onReplaced }: TextEditorOptions,
) {
  const {
    value,
    defaultValue,
    editable = true,
    autoFocus = false,
    id,
    dir,
    lang,
    invalid = false,
    classNames,
    unstyled = false,
  } = props;
  const { content } = kit;
  const callbacks = useLatest(props);
  const [html, setHtml] = useState('');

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
    class: [unstyled ? '' : 'lipikit-content', classNames?.content].filter(Boolean).join(' '),
    'data-part': 'content',
    ...(id ? { id } : {}),
    ...(dir ? { dir } : {}),
    ...(lang ? { lang } : {}),
    ...(invalid ? { 'aria-invalid': 'true' } : {}),
    ...(editable ? {} : { 'aria-readonly': 'true' }),
    ...(props['aria-describedby'] ? { 'aria-describedby': props['aria-describedby'] } : {}),
  });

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
      injectCSS: false,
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
          spellcheck: String(spellcheck),
        },
      },
    });
  }, [editor, attributeKey, spellcheck]);

  useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isEditable !== editable)
      editor.setEditable(editable, false);
  }, [editor, editable]);

  const replaced = useLatest(onReplaced);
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
  }, [editor, valueKey, content, callbacks, kit, replaced]);

  return { editor, html, setHtml };
}
