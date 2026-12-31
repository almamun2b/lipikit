import type * as Preset from '@docusaurus/preset-classic';
import type { Config } from '@docusaurus/types';

import { darkCode, lightCode } from './code-colours.ts';
import { codeFromFile } from './code-from-file.ts';
import { DESCRIPTION, KEYWORDS, REPO, SITE, TITLE } from './seo.ts';

const url = process.env.DOCS_URL ?? 'https://almamun2b.github.io';
const baseUrl = process.env.DOCS_BASE_URL ?? '/lipikit/';
const home = `${url}${baseUrl}`;

// The usual one drops `@scope` and `light-dark()`, and the demos would lose their dark colours.
process.env.USE_SIMPLE_CSS_MINIFIER = 'true';

const config: Config = {
  title: SITE,
  tagline: TITLE,
  favicon: 'img/logo.svg',
  url,
  baseUrl,
  organizationName: 'almamun2b',
  projectName: 'lipikit',
  trailingSlash: false,
  // Puts the site's own CSS in a cascade layer, so its global rules don't restyle the editor.
  future: { v4: { useCssCascadeLayers: true } },
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: { format: 'detect', hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: { defaultLocale: 'en', locales: ['en'] },

  headTags: [
    {
      tagName: 'link',
      attributes: { rel: 'apple-touch-icon', href: `${baseUrl}img/apple-touch-icon.png` },
    },
    {
      tagName: 'script',
      attributes: { type: 'application/ld+json' },
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'WebSite', name: SITE, alternateName: TITLE, url: home },
          {
            '@type': 'SoftwareSourceCode',
            name: SITE,
            description: DESCRIPTION,
            url: home,
            codeRepository: REPO,
            programmingLanguage: 'TypeScript',
            runtimePlatform: 'Web browser',
            license: 'https://opensource.org/license/mit',
            keywords: KEYWORDS.join(', '),
            author: {
              '@type': 'Person',
              name: 'Md Abdul Mamun',
              url: 'https://github.com/almamun2b',
            },
          },
        ],
      }),
    },
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          beforeDefaultRemarkPlugins: [codeFromFile],
          editUrl: `${REPO}/edit/main/apps/docs/`,
          showLastUpdateTime: true,
        },
        blog: false,
        theme: { customCss: './src/css/custom.css' },
        sitemap: {
          lastmod: 'date',
          changefreq: null,
          priority: null,
          ignorePatterns: [`${baseUrl}search`],
        },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'demos',
        path: 'demos',
        routeBasePath: 'demos',
        sidebarPath: './sidebars.demos.ts',
        beforeDefaultRemarkPlugins: [codeFromFile],
        editUrl: `${REPO}/edit/main/apps/docs/`,
      },
    ],
    [
      'docusaurus-plugin-typedoc',
      {
        entryPoints: [
          'core',
          'react',
          'element',
          'server',
          'plugin-math',
          'plugin-markdown',
          'plugin-pages',
          'plugin-docx',
          'plugin-comments',
          'plugin-collaboration',
          'plugin-ai',
          'plugin-track-changes',
        ].map((name) => `../../packages/${name}/src/index.ts`),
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
      {
        hashed: true,
        indexBlog: false,
        docsRouteBasePath: ['/docs', '/demos'],
        docsDir: ['docs', 'demos'],
      },
    ],
  ],

  themeConfig: {
    image: 'img/social-card.png',
    metadata: [
      { name: 'keywords', content: KEYWORDS.join(', ') },
      { name: 'author', content: 'Md Abdul Mamun' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: SITE },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: TITLE },
    ],
    colorMode: { respectPrefersColorScheme: true },
    docs: { sidebar: { hideable: true } },
    announcementBar: {
      id: 'pre-release',
      content: `Lipikit is in active development — the first npm release is on the way. <a href="${REPO}">Follow it on GitHub</a>.`,
      isCloseable: true,
    },
    navbar: {
      title: SITE,
      logo: { alt: 'Lipikit logo', src: 'img/logo.svg' },
      items: [
        { type: 'docSidebar', sidebarId: 'docs', label: 'Docs', position: 'left' },
        { to: '/docs/features', label: 'Features', position: 'left' },
        { to: '/demos', label: 'Demos', position: 'left' },
        { to: '/playground', label: 'Playground', position: 'left' },
        { type: 'docSidebar', sidebarId: 'api', label: 'API', position: 'left' },
        // Copied beside the site when it is published: see docs.yml.
        { href: 'pathname:///storybook/', label: 'Storybook', position: 'left' },
        { href: REPO, label: 'GitHub', position: 'right' },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Learn',
          items: [
            { label: 'Getting started', to: '/docs/getting-started' },
            { label: 'Features', to: '/docs/features' },
            { label: 'Demos', to: '/demos' },
            { label: 'Configuration', to: '/docs/configuration' },
            { label: 'Theming', to: '/docs/theming' },
          ],
        },
        {
          title: 'Frameworks',
          items: [
            { label: 'React', to: '/docs/frameworks/react' },
            { label: 'Next.js', to: '/docs/frameworks/nextjs' },
            { label: 'Plain HTML', to: '/docs/frameworks/html' },
            { label: 'Vue, Angular, Svelte', to: '/docs/frameworks/others' },
          ],
        },
        {
          title: 'Project',
          items: [
            { label: 'GitHub', href: REPO },
            { label: 'Issues', href: `${REPO}/issues` },
            { label: 'Roadmap', href: `${REPO}/blob/main/FEATURES.md` },
            { label: 'Security', href: `${REPO}/blob/main/SECURITY.md` },
          ],
        },
      ],
      copyright: 'Lipikit rich text editor — free and open source under the MIT licence.',
    },
    prism: {
      theme: lightCode,
      darkTheme: darkCode,
      additionalLanguages: ['bash', 'php', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
