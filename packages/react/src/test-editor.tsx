import type { Editor } from '@lipikit/core';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactNode } from 'react';
import { afterEach, expect } from 'vitest';

import { useLipikit } from './editor/context';
import { LipikitContent } from './editor/LipikitContent';
import { LipikitEditor, type LipikitEditorProps } from './editor/LipikitEditor';
import { LipikitRoot } from './editor/LipikitRoot';
import type { LipikitHandle, LipikitRootProps } from './editor/types';
import { useEditorVersion } from './editor/use-editor-version';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const ready = (container: HTMLElement) =>
  waitFor(() => expect(container.querySelector('[data-part="content"]')).not.toBeNull());

const handle = () => {
  const ref = createRef<LipikitHandle>();
  const editor = () => ref.current!.editor as Editor;
  const html = () => ref.current!.getHTML();
  return { ref, editor, html, user: userEvent.setup() };
};

/** The whole editor, ready to use. */
export async function setup(props: LipikitEditorProps = {}) {
  const it = handle();
  const view = render(<LipikitEditor ref={it.ref} {...props} />);
  await ready(view.container);
  const status = () => view.container.querySelector<HTMLElement>('[data-part="status-bar"]')!;
  return { ...view, ...it, status };
}

function Live({ children }: { children: () => ReactNode }) {
  const { editor } = useLipikit();
  useEditorVersion(editor);
  return children();
}

/** One part of the editor beside its text. */
export async function part(draw: () => ReactNode, props: Omit<LipikitRootProps, 'children'>) {
  const it = handle();
  const view = render(
    <LipikitRoot ref={it.ref} {...props}>
      <LipikitContent />
      <div data-testid="part">
        <Live>{draw}</Live>
      </div>
    </LipikitRoot>,
  );
  await ready(view.container);
  const inPart = () => within(screen.getByTestId('part'));
  return { ...view, ...it, inPart };
}

/** A storage adapter that forgets everything after the test. */
export const memory = () => {
  const values = new Map<string, string>();
  return {
    values,
    get: (key: string) => values.get(key) ?? null,
    set: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};
