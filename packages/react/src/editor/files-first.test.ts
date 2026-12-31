import type { Editor } from '@lipikit/core';
import { afterEach, expect, it, vi } from 'vitest';

import { sendFilesFirst } from './files-first';

afterEach(() => {
  document.body.replaceChildren();
});

it('lets the author try again when storing breaks off, and says why', async () => {
  const dom = document.createElement('div');
  dom.innerHTML = '<p data-pending="1"></p>';
  const notify = vi.fn();
  const uploadPending = vi.fn(() => Promise.reject(new Error('Offline')));
  const editor = {
    view: { dom },
    storage: { lipikitMedia: { uploadPending }, lipikit: { bridge: { notify } } },
  } as unknown as Editor;
  const form = document.createElement('form');
  document.body.append(form);
  const stop = sendFilesFirst(form, () => editor);
  const submit = () => form.dispatchEvent(new SubmitEvent('submit', { cancelable: true }));

  expect(submit()).toBe(false);
  await vi.waitFor(() => expect(notify).toHaveBeenCalledWith('Offline', 'error'));
  submit();
  expect(uploadPending).toHaveBeenCalledTimes(2);
  stop();
});
