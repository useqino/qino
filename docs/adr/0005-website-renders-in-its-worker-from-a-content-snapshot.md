# The website renders in its Worker from a content snapshot

Supersedes [ADR 0003](0003-website-serves-prerendered-files-through-a-negotiation-worker.md).

qino.works builds with Cloudflare's Vite plugin, so dev, prerendering and requests all run in workerd and read content from the content snapshot (ADR 0004). It does this to prove the snapshot on qino's own site. The build still prerenders every page and Markdown URL, and the Worker serves those files first: it negotiates Markdown and serves the prerendered 404 pages as before, and hands a request to TanStack Start only when no file answers it, or for `/contentlayer-exit?repo=`, whose prerendered file is generic. MDX bodies render without evaluating code: the server parses them with `remark-mdx` into an HTML syntax tree, and the page builds elements from it with `hast-util-to-jsx-runtime`, so an MDX expression, `import` or `export` fails the build.

## Consequences

- `next-mdx-remote` and Nitro leave the website. The Nitro recipe keeps the step that copies `content/` next to a server on presets with a filesystem.
- The plugin is the 1.x line, which reads `wrangler.jsonc` and builds what `wrangler deploy` deploys, so Workers Builds is unchanged.
- Every request the build prerenders goes to Start, through a header the Worker honours only on `localhost`, so the prerender never serves a file it's still writing.
- Static server function results stay frozen for client navigation. workerd can't write files, so the Worker sends each result to a collector the build runs in Node, which writes it where TanStack's middleware would.
- Dev runs in workerd too, with `qino build --watch` rewriting the snapshot, and environment variables come from `.dev.vars`, not the shell.
- Star and download counts stay frozen at build time in the prerendered pages, and the browser refreshes them. A page Start renders on request fetches them live. No secret is deployed.

## Considered Options

- **Rendering every page on request.** Rejected: each view would cost Worker CPU, and a rendering bug would reach every page. Prerendered files stay the fast path.
- **Keeping the prerender on Node and the Worker separate.** Rejected: the code that prerenders wouldn't be the code that serves, and the snapshot would go unproven in production.
- **The plugin's 2.x line.** Rejected for now: it ignores `wrangler.jsonc`, and wrangler can't deploy what it builds, so Workers Builds would need the `cf` CLI.
- **Running static server functions live in the Worker on client navigation.** Rejected: each navigation would cost Worker CPU to parse MDX.
