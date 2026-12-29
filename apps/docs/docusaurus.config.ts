import type * as Preset from '@docusaurus/preset-classic';
import type { Config } from '@docusaurus/types';
import { themes } from 'prism-react-renderer';

const REPO = 'https://github.com/almamun2b/lipikit';

const config: Config = {
  title: 'Lipikit',
  tagline: 'A fully customisable rich text editor for React and any website',
  favicon: 'img/logo.svg',
  url: process.env.DOCS_URL ?? 'https://almamun2b.github.io',
  baseUrl: process.env.DOCS_BASE_URL ?? '/lipikit/',
  organizationName: 'almamun2b',
  projectName: 'lipikit',
  trailingSlash: false,
  // Puts the site's own CSS in a cascade layer, so its global rules don't restyle the editor.
  future: { v4: { useCssCascadeLayers: true } },
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: { format: 'detect', hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: { defaultLocale: 'en', locales: ['en'] },

  presets: [
    [
      'classic',
      {
        docs: { sidebarPath: './sidebars.ts', editUrl: `${REPO}/edit/main/apps/docs/` },
        blog: false,
        theme: { customCss: './src/css/custom.css' },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      'docusaurus-plugin-typedoc',
      {
        entryPoints: ['core', 'react', 'element', 'server'].map(
          (name) => `../../packages/${name}/src/index.ts`,
        ),
        tsconfig: './typedoc.tsconfig.json',
        out: 'docs/api',
        readme: 'none',
        excludeExternals: true,
        sidebar: { autoConfiguration: false },
      },
    ],
  ],

  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      { hashed: true, indexBlog: false, docsRouteBasePath: '/docs' },
    ],
  ],

  themeConfig: {
    colorMode: { respectPrefersColorScheme: true },
    navbar: {
      title: 'Lipikit',
      logo: { alt: '', src: 'img/logo.svg' },
      items: [
        { type: 'docSidebar', sidebarId: 'docs', label: 'Docs', position: 'left' },
        { to: '/playground', label: 'Playground', position: 'left' },
        { type: 'docSidebar', sidebarId: 'api', label: 'API', position: 'left' },
        // Copied beside the site when it is published: see docs.yml.
        { href: 'pathname:///storybook/', label: 'Storybook', position: 'left' },
        { href: REPO, label: 'GitHub', position: 'right' },
      ],
    },
    footer: {
      links: [
        { label: 'Getting started', to: '/docs/getting-started' },
        { label: 'Features', href: `${REPO}/blob/main/FEATURES.md` },
        { label: 'Issues', href: `${REPO}/issues` },
      ],
      copyright: 'MIT licensed.',
    },
    prism: {
      theme: themes.github,
      darkTheme: themes.dracula,
      additionalLanguages: ['bash', 'php', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
