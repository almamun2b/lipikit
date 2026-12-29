import { defaultIcons, Icon, LipikitRoot } from '@lipikit/react';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { COLOR_NAMES } from './tokens';

const meta = { title: 'Design system' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Swatches({ names }: { names: readonly string[] }) {
  return (
    <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', padding: 0, listStyle: 'none' }}>
      {names.map((name) => (
        <li key={name} style={{ width: '12rem' }}>
          <span
            aria-hidden="true"
            style={{
              display: 'block',
              height: '3rem',
              border: '1px solid var(--lipikit-color-border)',
              borderRadius: 'var(--lipikit-radius-md)',
              background: `var(--lipikit-${name})`,
            }}
          />
          <code>--lipikit-{name}</code>
        </li>
      ))}
    </ul>
  );
}

export const Colours: Story = {
  render: () => (
    <div data-lipikit="" data-theme="inherit">
      <h2>Interface</h2>
      <Swatches
        names={[
          'surface',
          'surface-raised',
          'surface-sunken',
          'text',
          'text-muted',
          'border',
          'border-strong',
          'accent',
          'accent-text',
          'danger',
          'warning',
          'success',
        ].map((name) => `color-${name}`)}
      />
      <h2>Text colours in documents</h2>
      <Swatches names={COLOR_NAMES.map((name) => `ink-${name}`)} />
      <h2>Highlights in documents</h2>
      <Swatches names={COLOR_NAMES.map((name) => `mark-${name}`)} />
    </div>
  ),
};

export const Icons: Story = {
  render: () => (
    <LipikitRoot label="Icons">
      <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', listStyle: 'none' }}>
        {Object.keys(defaultIcons).map((name) => (
          <li key={name} style={{ width: '8rem', textAlign: 'center' }}>
            <Icon name={name} />
            <div>
              <code>{name}</code>
            </div>
          </li>
        ))}
      </ul>
    </LipikitRoot>
  ),
};
