'use client';

import { KolomEditor } from 'kolom';

export function Editor({ initial }: { initial: string }) {
  return <KolomEditor name="body" label="Body" defaultValue={initial} fallback={<p>Loading…</p>} />;
}
