---
title: Images, video and audio
description: 'Upload, paste, resize, crop and caption images, video and audio in the Lipikit editor, with your own storage.'
keywords: [image upload editor, crop images, video embed]
---

Without adapters, authors add media by web address. Uploads and a media library appear when you
say how to do them. Lipikit has no storage of its own and holds no keys.

```tsx
<LipikitEditor
  adapters={{
    media: {
      upload: async (file, { kind, onProgress, signal }) => {
        const body = new FormData();
        body.append('file', file);
        const response = await fetch(`/upload?kind=${kind}`, { method: 'POST', body, signal });
        if (!response.ok) throw new Error('The server refused the file.');
        const saved = await response.json();
        return { src: saved.url, id: saved.id };
      },
      pick: async (kind) => openMyLibrary(kind), // resolve null when closed
    },
  }}
/>
```

- `src` must be an `https` address; others are removed by the sanitizer.
- The message of a thrown `Error` is shown to the author, with a button to try again.
- `id` is kept on the block as `data-mediaid`.
- Call `onProgress(0…100)` if you can measure it (with `XMLHttpRequest`, for example).

Files can be chosen, pasted or dropped. Accepted types and sizes come from the
[content rules](./content-rules.md); check them again on your server.

## Upload when saving

By default a file is sent as soon as it is added. With `uploadOn: 'save'` it waits in the
browser, so an abandoned draft leaves nothing in your storage.

```tsx
const ref = useRef<LipikitHandle>(null);

async function save() {
  const result = await ref.current!.uploadPending();
  if (!result.ok) return alert(result.error);
  await store(result.html);
}

<LipikitEditor ref={ref} adapters={{ media: { upload, uploadOn: 'save' } }} />;
```

A file that is not uploaded yet is never part of the HTML from `onChange`.

## Crop and rotate

With an `upload` adapter, a selected picture has a **Crop and rotate** button: quarter turns,
mirroring, and a crop that can be dragged or moved with the arrow keys (`Shift` changes its size),
free or in a fixed shape. The result is a new file sent through your `upload` adapter; the old
file is left where it is, and undo brings it back into the text.

The browser must be allowed to read the old picture, so one from another host needs a CORS header
(`Access-Control-Allow-Origin`). GIF and SVG pictures are left as they are.

## Preview

The `preview` tool appears when you give a `preview` adapter, which turns the editor's HTML into
what your site shows:

```tsx
<LipikitEditor adapters={{ preview: async (html) => await cleanOnServer(html) }} />
```
