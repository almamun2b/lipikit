import { LipikitEditor, type Adapters } from 'lipikit';

/** Stands in for your server. The real one is in the guide on this page. */
const store = async (file: File) => {
  await new Promise((done) => setTimeout(done, 1000));
  return URL.createObjectURL(file);
};

// Outside the component, so it stays the same object.
const adapters: Adapters = {
  media: { upload: async (file) => ({ src: await store(file) }) },
};

export function UploadEditor() {
  return (
    <LipikitEditor
      label="Body"
      toolbar="bold italic | image video audio"
      adapters={adapters}
      // `blob` is for the stand-in only: files of your server have an https address.
      content={{ media: { protocols: ['https', 'blob'], maxSize: { image: 5_000_000 } } }}
      defaultValue="<p>Add, paste or drop a picture here.</p>"
    />
  );
}
