# Examples

Small apps that use Lipikit the way your app would. They use the packages of this repository
(`workspace:*`); in your own project use the published versions instead.

| Folder                         | Shows                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------- |
| [`vite-react`](vite-react)     | the smallest React app: the text in your own state                                            |
| [`custom-tools`](custom-tools) | **your own buttons, windows, blocks and more**, one small file for each                       |
| [`demos`](demos)               | the code of every [demo](https://almamun2b.github.io/lipikit/demos) of the documentation site |
| [`next`](next)                 | Next.js: cleaning and saving on the server, an upload route, a block of your own              |
| [`vue`](vue)                   | the web component with `v-model`-like binding, a tool and a Vue window                        |
| [`vanilla-html`](vanilla-html) | one HTML file without a build step: a form, a tool, a mark and a `<dialog>`                   |
| [`shared`](shared)             | parts the others use: a media library window and a stand-in for an upload server              |

```bash
pnpm install && pnpm build          # once, from the repository root
pnpm --filter ./examples/custom-tools dev
```

Put another folder name in its place for the others. `vanilla-html` needs no build of its own: serve the
repository root with any static server and open `/examples/vanilla-html/`.

Every example is used by a browser test (`e2e/examples.spec.ts`, `e2e/vue.spec.ts`), so it works.
