# Shared by the examples

- `src/media-library.tsx`: a window that shows the files your site already has. The playground, the docs
  site, Storybook and `custom-tools` all use this one. Copy it and change it.
- `src/uploads.ts`: a Vite plugin that stands in for your server's upload route. It keeps files in memory,
  so they are gone after a restart. Do not use it in production.
