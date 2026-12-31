import { createKit, type Adapters, type LipikitOptions, type OwnToolOption } from '@lipikit/core';
import { useMemo } from 'react';

import { useLatest } from './use-latest';

/**
 * The options are read once per editor; only a change of what is listed here makes a new one.
 * Adapters are wrapped, so new functions on every render don't.
 */
export function useKit(options: LipikitOptions) {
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
    options.dragHandle,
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
