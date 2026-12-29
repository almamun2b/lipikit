import {
  Button,
  ColorPanel,
  Dialog,
  Field,
  LipikitRoot,
  Menu,
  MenuHeading,
  MenuItem,
  Popover,
  TableGrid,
} from '@lipikit/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';

/** The parts live inside an editor: it gives them their words, icons and tokens. */
const Frame = ({ children }: { children: ReactNode }) => (
  <LipikitRoot label="Parts">
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', padding: '1rem' }}>
      {children}
    </div>
  </LipikitRoot>
);

const meta = { title: 'Parts' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Buttons: Story = {
  render: () => (
    <Frame>
      <Button icon="bold" label="Bold" shortcut="Mod+B" />
      <Button icon="italic" label="Italic" active />
      <Button icon="link" label="Link" disabled />
      <Button variant="outline">Outline</Button>
      <Button variant="primary">Primary</Button>
      <Button variant="danger">Remove</Button>
    </Frame>
  ),
};

export const Fields: Story = {
  render: () => (
    <Frame>
      <Field label="Address" hint="Starts with https://" />
      <Field label="Width" before="W" defaultValue="640" />
      <Field label="Title" error="Please fill in this field." />
    </Frame>
  ),
};

function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        Open a window
      </Button>
      {open ? (
        <Dialog title="A window" description="Escape closes it." onClose={() => setOpen(false)}>
          <Field label="Name" data-autofocus />
        </Dialog>
      ) : null}
    </>
  );
}

export const Windows: Story = {
  render: () => (
    <Frame>
      <DialogDemo />
    </Frame>
  ),
};

export const MenusAndPanels: Story = {
  render: () => (
    <Frame>
      <Menu label="More" trigger={<Button variant="outline">Menu</Button>}>
        <MenuHeading>Insert</MenuHeading>
        <MenuItem icon="table" onSelect={() => {}}>
          Table
        </MenuItem>
        <MenuItem icon="link" shortcut="Mod+K" onSelect={() => {}}>
          Link
        </MenuItem>
      </Menu>
      <Popover label="Text colour" trigger={<Button variant="outline">Colours</Button>}>
        {(close) => <ColorPanel use="ink" close={close} />}
      </Popover>
      <Popover label="Table size" trigger={<Button variant="outline">Table size</Button>}>
        {(close) => <TableGrid close={close} />}
      </Popover>
    </Frame>
  ),
};
