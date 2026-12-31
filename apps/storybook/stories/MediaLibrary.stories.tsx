import { definePlugin, defineTool, LipikitEditor, type OwnToolOption } from '@lipikit/react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { MediaLibrary, type StoredFile } from '@lipikit/example-shared/media-library';

const picture = (color: string, width: number, height: number) =>
  // Relative to the page: the published Storybook lives in a folder of the docs site.
  new URL(`pictures/${color}-${width}x${height}.svg`, document.baseURI).pathname;

const FILES: StoredFile[] = [
  { id: '1', kind: 'image', name: 'Wide picture', src: picture('violet', 1200, 750) },
  { id: '2', kind: 'image', name: 'Tall picture', src: picture('teal', 400, 800) },
  { id: '3', kind: 'image', name: 'Square picture', src: picture('rose', 600, 600) },
];

const fromLibrary: OwnToolOption = {
  id: 'library',
  label: 'From our media',
  icon: 'library',
  slash: true,
  run: ({ ui }) => ui.openDialog('mediaLibrary'),
};

const library = definePlugin({
  name: 'mediaLibrary',
  tools: [
    defineTool({
      id: 'mediaLibrary',
      label: 'Media library',
      icon: 'library',
      section: 'insert',
      run: ({ ui }) => ui.openDialog('mediaLibrary'),
    }),
  ],
});

const meta = {
  title: 'Media library',
  component: LipikitEditor,
  parameters: {
    docs: {
      description: {
        component:
          'An example, not a part of Lipikit: the window and its files are yours, added with `dialogs`, `toolOptions` and `insertMedia`.',
      },
    },
  },
  args: {
    label: 'Body',
    defaultValue: '<p>Open the list beside the image button.</p>',
    dialogs: {
      mediaLibrary: ({ onClose }) => <MediaLibrary files={FILES} kind="image" onClose={onClose} />,
    },
  },
} satisfies Meta<typeof LipikitEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An option of your own under the image button, and in the `/` menu. */
export const InTheList: Story = {
  args: { toolbar: 'bold italic | link image', toolOptions: { image: [fromLibrary] } },
};

/** A button of its own in the bar. */
export const AsAButton: Story = {
  args: { plugins: [library], toolbar: 'bold italic | link mediaLibrary' },
};
