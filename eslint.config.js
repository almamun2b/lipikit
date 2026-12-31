import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const forbid = (files, patterns, message) => ({
  files,
  rules: {
    'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }],
  },
});

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
      '**/.turbo/**',
      '**/.docusaurus/**',
      '**/storybook-static/**',
      '**/.next/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    files: ['**/*.tsx'],
    ...jsxA11y.flatConfigs.recommended,
  },
  {
    files: ['**/*.tsx'],
    rules: {
      // Toolbars, grids and panels handle the keys of the controls inside them (WAI-ARIA), so
      // key handlers on a container are fine; a container that reacts to the mouse is not.
      'jsx-a11y/no-noninteractive-element-interactions': [
        'error',
        { handlers: ['onClick', 'onMouseDown', 'onMouseUp'] },
      ],
      'jsx-a11y/no-static-element-interactions': [
        'error',
        { handlers: ['onClick', 'onMouseDown', 'onMouseUp'] },
      ],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    files: ['packages/*/src/**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
    },
  },
  forbid(
    ['packages/core/src/**'],
    ['react', 'react-dom', 'react/*', '@tiptap/react', '@tiptap/react/*', '@lipikit/*'],
    'core is headless and depends on no other Lipikit package (ARCHITECTURE.md).',
  ),
  forbid(
    ['packages/plugin-*/src/**'],
    ['react', 'react-dom', 'react/*', '@tiptap/react', '@tiptap/react/*', '@lipikit/react'],
    'plugins are headless, so every UI can use them (ARCHITECTURE.md).',
  ),
  {
    // Replaces the rule for the rest of core, so it names what that one forbids too.
    files: ['packages/core/src/{content,highlight}/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`^(@tiptap/|@lipikit/|react($|[-/])|(\.\./)+(kernel|plugins|presets|storage|i18n|index)($|/))`,
              message: 'content/ and highlight/ are shared with the server: no editor, no DOM.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/server/src/**'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(@lipikit/(?!core/(content|highlight)$)|@tiptap/|react)',
              message: 'server imports only the DOM-free entries of core.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
