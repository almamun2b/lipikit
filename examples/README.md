# Examples

Small apps that use Lipikit the way your app would. They use the packages of this repository
(`workspace:*`); in your own project use the published versions instead.

```bash
pnpm install && pnpm build          # once, from the repository root
pnpm --filter ./examples/vite-react dev
pnpm --filter ./examples/next dev
pnpm --filter ./examples/vue dev
```

`vanilla-html` needs no build: after `pnpm build`, serve the repository root with any static
server and open `/examples/vanilla-html/`.
