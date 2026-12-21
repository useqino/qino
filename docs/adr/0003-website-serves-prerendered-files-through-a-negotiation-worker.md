---
status: superseded by ADR-0005
---

# The website serves prerendered files through a negotiation Worker

qino.works moved from Vercel to Cloudflare, where its domain already lives. It deploys as a Worker that serves the prerendered pages and Markdown URLs as static assets, and doesn't render anything on request. `@qino/cms` reads content with `node:fs`, and a Worker has no filesystem holding `content/`: with Cloudflare's Vite plugin or Nitro's Cloudflare preset, even the prerender runs in workerd and fails. So the build still prerenders on Node, every Markdown URL included, and the Worker in front of the files only negotiates Markdown on page paths with `negotiateMarkdown`, then serves the matching file.

## Consequences

A page or Markdown URL the build didn't prerender is a 404: nothing can render it later. Anything a page computes per request, like `/contentlayer-exit`'s `?repo=`, runs in the browser. The `nitro-on-vercel` recipe no longer describes the live site, so its routes file lives with the recipe rather than in the website.

## Considered Options

- **Render on request in the Worker**, bundling `content/` into it as extra modules so qino's file reads find it. Rejected: untested, and it would rely on how the bundle lays out files.
- **A content source in `@qino/cms` that doesn't need a filesystem**, filled from a snapshot `qino build` writes. Rejected for this move as product work with a public API; it's tracked separately, and would let the site render on request again.
