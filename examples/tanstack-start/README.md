# qino without a filesystem

A TanStack Start site served by a Cloudflare Worker, which has no filesystem. It reads its content from the content snapshot `qino build` writes, in dev, while prerendering, and on each request.

- `qino/index.ts` sets `cli.build.contentSnapshot`, so `qino build` writes `qino/_generated/content-snapshot.js`. It also sets `contentSnapshot`, so the site imports that file and never reads one from disk.
- Entry bodies go from Markdown to an HTML syntax tree on the server (`src/server/to-hast.ts`), then to elements in `src/components/markdown-body.tsx`. Nothing evaluates code, which Workers forbid.
- `vite build` prerenders the home, post and docs pages in workerd. The author pages and Markdown URLs, such as `/posts/hello-workerd.md`, are left to the Worker, which renders them on each request.

## Commands

From the repository root:

```bash
pnpm turbo run build --filter=tanstack-start   # qino build, then vite build
pnpm --filter tanstack-start dev               # qino build --watch next to vite dev
pnpm --filter tanstack-start test              # serves the build in workerd and checks each kind of page
```

`pnpm dev` rewrites the snapshot whenever a file in `content/` changes, and the next page load shows the change. A change to `qino/` needs a restart.
