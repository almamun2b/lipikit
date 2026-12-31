import {
  Button,
  definePlugin,
  defineTool,
  Dialog,
  LipikitEditor,
  useLipikit,
} from '@lipikit/react';
import type { Meta, StoryObj } from '@storybook/react-vite';

const SAMPLE =
  '<h2>Heading</h2><p>Some <strong>bold</strong> and <em>italic</em> text with a <a href="https://example.com">link</a>.</p><ul><li><p>One</p></li><li><p>Two</p></li></ul>';

const meta = {
  title: 'Editor',
  component: LipikitEditor,
  args: { label: 'Body', defaultValue: SAMPLE },
  argTypes: {
    preset: { control: 'select', options: ['full', 'document', 'blog', 'basic', 'minimal'] },
    locale: { control: 'inline-radio', options: ['en', 'bn'] },
    editable: { control: 'boolean' },
    statusBar: { control: 'boolean' },
    bubbleMenus: { control: 'boolean' },
    dragHandle: { control: 'boolean' },
  },
} satisfies Meta<typeof LipikitEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {};
export const Minimal: Story = { args: { preset: 'minimal' } };
export const OwnToolbar: Story = {
  args: { toolbar: ['undo redo | bold italic', 'align | bulletList orderedList | table'] },
};
export const Bengali: Story = {
  args: { locale: 'bn', defaultValue: '<p>বাংলায় লিখুন।</p>' },
};
export const ReadOnly: Story = { args: { editable: false } };
export const Unstyled: Story = {
  args: { unstyled: true },
  // Bare markup is the point: there is nothing of ours to check.
  parameters: { a11y: { test: 'todo' } },
};
export const SquareCorners: Story = { args: { theme: { radius: 'none' } } };
export const OwnColours: Story = {
  args: {
    theme: { tokens: { 'color-accent': '#be123c', 'color-accent-text': '#9f1239' } },
  },
};

function Greeting({ onClose }: { onClose: () => void }) {
  const { editor } = useLipikit();
  return (
    <Dialog title="Greeting" onClose={onClose}>
      <Button
        variant="primary"
        onClick={() => {
          editor.commands.insertContent('Hello!');
          onClose();
        }}
      >
        Insert
      </Button>
    </Dialog>
  );
}

const greeting = definePlugin({
  name: 'greeting',
  tools: [
    defineTool({
      id: 'greeting',
      label: 'Greeting',
      icon: 'emoji',
      section: 'insert',
      run: ({ ui }) => ui.openDialog('greeting'),
    }),
  ],
});

export const OwnToolAndWindow: Story = {
  args: {
    plugins: [greeting],
    toolbar: 'bold italic | greeting',
    dialogs: { greeting: ({ onClose }) => <Greeting onClose={onClose} /> },
  },
};
