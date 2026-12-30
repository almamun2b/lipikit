import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../stories/*.stories.tsx'],
  staticDirs: ['../public'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  core: { disableTelemetry: true },
  managerHead: (head) => `${head}
<meta name="description" content="Every tool, dialog, preset and theme of the Lipikit rich text editor, to try and to read." />`,
};

export default config;
