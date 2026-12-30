---
slug: /media
title: Images, video and audio
description: 'Upload, paste, resize, crop and caption images, video and audio in the Lipikit editor, with your own storage.'
keywords: [image upload editor, crop images, video embed]
---

Authors add pictures, videos and sounds from their device, by web address, by pasting or by
dropping files. A file shows at once. Give an `upload` function to store it: Lipikit has no storage
of its own and holds no keys.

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
    },
  }}
/>
```

- `src` is an `https` address or one of your own site, such as `/files/cat.png`. To allow `http` as
  well, set `content.media.protocols` in the [content rules](../customise/content-rules.md). Any other address,
  such as `blob:` or `data:`, is refused and the author is told: it would not outlive the page.
- The message of a thrown `Error` is shown to the author, with a button to try again.
- `id` is kept on the block as `data-mediaid`.
- `alt` may be returned too, when your storage holds a description. The name of the file is never used
  as one: it tells a reader nothing. The author writes the description, or says that the picture only
  decorates, and the [accessibility check](./accessibility.md) lists what is missing.
- Call `onProgress(0…100)` if you can measure it (with `XMLHttpRequest`, for example).

Accepted types and sizes come from the content rules; check them again on your server.

## Without an upload function

The file is still shown, with the label **Not uploaded yet**. It lives only in that browser tab, so
it is never part of the HTML, and `uploadPending()` returns an error instead of dropping it
unseen.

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

In a form, an editor with a `name` (and `<lipikit-editor>`) does this by itself: the files are
stored first, then the form is sent. If one fails, the form is not sent and the author is told why.
For a form around an editor without a `name`, use `sendFilesFirst(form, () => editor)`.

## Choose what is offered

`sources` sets the ways to add media and their order. The first one is what the button itself does;
the rest are behind its ▾.

```tsx
<LipikitEditor adapters={{ media: { upload, sources: ['device'] } }} /> // no web addresses
<LipikitEditor adapters={{ media: { sources: ['url'] } }} /> // no files of the device
```

## Your media library

Lipikit has no media library of its own: every site keeps its files elsewhere and shows them in its own
way. By default the lists offer **Upload from device** and **From URL**. The library in the demos is an
example to copy and change; you bring the window, the editor brings the place for it.

Add an option of your own to the ▾ list with `toolOptions`, open a window of your own with
`dialogs`, and put the chosen files in with `insertMedia`:

```tsx
import { Button, Dialog, insertMedia, LipikitEditor, useLipikit } from 'lipikit';

function MediaLibrary({ files, onClose }: { files: MyFile[]; onClose: () => void }) {
  const { editor } = useLipikit();
  return (
    <Dialog title="Media library" size="lg" onClose={onClose}>
      {files.map((file) => (
        <Button
          key={file.id}
          onClick={() => {
            onClose();
            insertMedia(editor, 'image', { src: file.url, id: file.id, alt: file.description });
          }}
        >
          <img src={file.url} alt="" width={120} /> {file.name}
        </Button>
      ))}
    </Dialog>
  );
}

<LipikitEditor
  toolOptions={{
    image: [
      {
        id: 'library',
        label: 'From our media',
        icon: 'library',
        slash: true, // also in the "/" menu
        run: ({ ui }) => ui.openDialog('mediaLibrary'),
      },
    ],
  }}
  dialogs={{ mediaLibrary: ({ onClose }) => <MediaLibrary files={files} onClose={onClose} /> }}
/>;
```

`insertMedia(editor, kind, file)` takes `image`, `video` or `audio`, and one file or a list. Each
has a `src`, and may have an `id`, `alt` and `caption`. It returns `false` when the content rules
don't allow the address. Try it in the [playground](/playground), or see it with search and several
choices at once in [Storybook](pathname:///storybook/?path=/story/media-library--in-the-list).

If your library already has a window outside the editor, give it as `pick` instead. It adds
**Choose from media library** to the list, and to the menu over a picture for replacing it:

```tsx
<LipikitEditor adapters={{ media: { pick: async (kind) => openMyLibrary(kind) } }} />
```

`pick` resolves to `{ src, id, alt }`, or `null` when the author closed it.

## Crop and rotate

A selected picture has a **Crop and rotate** button: quarter turns,
mirroring, and a crop that can be dragged or moved with the arrow keys (`Shift` changes its size),
free or in a fixed shape. The result is a new file added like any other; the old
file is left where it is, and undo brings it back into the text.

The browser must be allowed to read the old picture, so one from another host needs a CORS header
(`Access-Control-Allow-Origin`). GIF and SVG pictures are left as they are.

## Preview

The `preview` tool appears when you give a `preview` adapter, which turns the editor's HTML into
what your site shows:

```tsx
<LipikitEditor adapters={{ preview: async (html) => await cleanOnServer(html) }} />
```
