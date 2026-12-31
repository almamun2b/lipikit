import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

const sidebars: SidebarsConfig = {
  demos: [
    {
      type: 'category',
      label: 'Demos',
      link: { type: 'doc', id: 'index' },
      collapsible: false,
      items: [
        {
          type: 'category',
          label: 'Start',
          collapsed: false,
          items: [
            'start/presets',
            'start/controlled',
            'start/form',
            'start/read-only',
            'start/inline',
            'start/autosave',
          ],
        },
        {
          type: 'category',
          label: 'Designs',
          collapsed: false,
          items: ['designs/mail-compose', 'designs/reply-box', 'designs/drag-handle'],
        },
        {
          type: 'category',
          label: 'Theme',
          collapsed: false,
          items: [
            'theme/light-and-dark',
            'theme/your-colours',
            'theme/site-colours',
            'theme/toolbar-colour',
            'theme/every-part',
            'theme/shadcn',
            'theme/bootstrap',
            'theme/shape',
            'theme/high-contrast',
            'theme/class-names',
            'theme/unstyled',
          ],
        },
        {
          type: 'category',
          label: 'Toolbar',
          collapsed: false,
          items: [
            'toolbar/your-toolbar',
            'toolbar/single-tools',
            'toolbar/menubar',
            'toolbar/right-click',
            'toolbar/shortcuts',
            'toolbar/icons',
            'toolbar/own-button',
            'toolbar/layout',
          ],
        },
        {
          type: 'category',
          label: 'Your own features',
          collapsed: false,
          items: [
            'features/button',
            'features/toggle',
            'features/dropdown',
            'features/form',
            'features/dialog-and-panel',
            'features/product-card',
            'features/status-item',
            'features/override',
          ],
        },
        {
          type: 'category',
          label: 'Media and data',
          collapsed: false,
          items: [
            'media/upload',
            'media/library',
            'media/mentions',
            'media/content-rules',
            'media/published-page',
          ],
        },
        {
          type: 'category',
          label: 'Plugin packages',
          collapsed: false,
          items: [
            'plugins/comments',
            'plugins/track-changes',
            'plugins/collaboration',
            'plugins/ai',
            'plugins/word',
            'plugins/pages',
            'plugins/markdown',
            'plugins/math',
          ],
        },
        {
          type: 'category',
          label: 'Languages',
          collapsed: false,
          items: ['language/bengali', 'language/right-to-left', 'language/your-words'],
        },
        {
          type: 'category',
          label: 'Frameworks',
          collapsed: false,
          items: ['frameworks/html', 'frameworks/vue', 'frameworks/nextjs'],
        },
      ],
    },
  ],
};

export default sidebars;
