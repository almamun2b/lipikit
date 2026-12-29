import type { Preview } from '@storybook/react-vite';

import '@kolom-editor/themes/styles.css';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Theme of the page around the editor',
      toolbar: { title: 'Theme', icon: 'mirror', items: ['light', 'dark'], dynamicTitle: true },
    },
    direction: {
      description: 'Writing direction',
      toolbar: { title: 'Direction', icon: 'transfer', items: ['ltr', 'rtl'], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: 'light', direction: 'ltr' },
  decorators: [
    (Story, context) => (
      <div
        data-theme={String(context.globals.theme)}
        dir={String(context.globals.direction)}
        style={{
          colorScheme: String(context.globals.theme),
          background: context.globals.theme === 'dark' ? '#0c0a13' : '#ffffff',
          color: context.globals.theme === 'dark' ? '#f2f0f7' : '#1a1523',
          padding: '1rem',
          minHeight: '100vh',
        }}
      >
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'fullscreen', a11y: { test: 'error' } },
};

export default preview;
