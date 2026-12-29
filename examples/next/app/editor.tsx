'use client';

import { LipikitEditor } from 'lipikit';

export function Editor({ initial }: { initial: string }) {
  return (
    <LipikitEditor name="body" label="Body" defaultValue={initial} fallback={<p>Loading…</p>} />
  );
}
