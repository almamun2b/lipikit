'use client';

import { LipikitEditor, type Adapters } from 'lipikit';

import { callToAction } from './cta';

const adapters: Adapters = {
  media: {
    upload: async (file, { signal }) => {
      const answer = await fetch('/uploads', { method: 'POST', body: file, signal });
      const { src, error } = (await answer.json()) as { src?: string; error?: string };
      if (!src) throw new Error(error ?? 'The file could not be stored. Try again.');
      return { src };
    },
  },
};

export function Editor({ initial }: { initial: string }) {
  return (
    <LipikitEditor
      name="body"
      label="Body"
      defaultValue={initial}
      adapters={adapters}
      plugins={[callToAction]}
      toolbar="block | bold italic | link image cta"
      icons={{ cta: <span aria-hidden="true">👉</span> }}
      fallback={<p>Loading…</p>}
    />
  );
}
