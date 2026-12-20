# qino website

TanStack Start renders the Markdown documentation in `content/docs` through
`@qino/cms`. Section pages include their body and child links. The homepage is a
placeholder.

Run commands from the repository root:

```sh
pnpm install
pnpm --filter @qino/cms build
pnpm --filter website dev
pnpm --filter website build
pnpm --filter website preview
```

Use the workspace commands so qino resolves its content and config relative to
`apps/website`. The website build validates content and generates qino types before
Vite runs. Keep `src/routeTree.gen.ts` in version control; Vite regenerates it.

The build prerenders every page, and every page's Markdown, into Nitro's public
output, `.output/public`: Cloudflare renders nothing on request (ADR 0003).
Workers Builds deploys `main` to production at `www.qino.works`, and every other
branch to a preview on workers.dev, and Cloudflare Web Analytics, set up on the
zone, measures visits and Core Web Vitals without a script in the site.
`/contentlayer-exit` is prerendered generic, and its `?repo=` query personalises
it in the browser.
`/migrate-from-contentlayer` redirects to it through `_redirects`.

The docs tree and compiled MDX are also generated during prerendering using
TanStack's experimental static-server-functions middleware. Production client
navigation fetches these results from `/__tsr/staticServerFnCache/*.json` rather
than compiling MDX through a server-function request, so they deploy with the
HTML in `.output/public`. The Start server runtime only runs in `vite dev` and
during prerendering.

`pnpm --filter website preview` runs `wrangler dev` for local production checks:
it serves `.output/public` through the Cloudflare Worker in `src/worker`, which
negotiates Markdown on pages with page Markdown (ADR 0003), and answers an
unknown path with the nearest not-found page and a 404. Build first.

Links preload on intent (hover, focus, or touch). Docs loader results stay fresh
while retained in the router's cache, using its default retention period. Content
updates require a rebuild; refresh an open page to pick up the new deployment.
Development uses live server functions and marks docs loaders stale immediately,
so revisiting a page refreshes its content. Content edits do not trigger automatic
hot reload. Internal documentation links in MDX use the router and intent
preloading; external links, downloads, and heading anchors use native links.
Unknown docs slugs are checked
against the docs tree, and unknown post slugs against the posts' slugs, before
any server function runs, and display the docs' or the blog's not-found page.
Missing static assets for known pages are deployment errors, with no runtime
compilation fallback. The error screen offers a full-page reload to recover from
a failed request or pick up a newer deployment. Other unknown URLs show a
site-wide not-found page. The build prerenders all three as `404.html` files
(`src/lib/not-found-pages.ts`).

SEO and LLM endpoints:

- Each page sets a canonical URL, Open Graph/Twitter tags and JSON-LD through
  `src/lib/get-page-head.ts`. The root route adds the site-wide JSON-LD on every
  page: the Organization, with its contact point and address, and the WebSite. A
  page's JSON-LD names the Organization as `publisher` by its `@id`,
  `site.organizationId`, rather than repeating it.
- `src/lib/site.ts` holds the site URL, the keywords, and the contact email and
  address that `SiteFooter` shows.
- The build writes `sitemap.xml`; `public/robots.txt` points to it.
- `qino build` (the `prebuild` script) writes `public/llms.txt`,
  `public/llms-full.txt` and `public/index.md`, served at the homepage's Markdown
  URL, from the `content/llms.md` template. They're gitignored, and as fresh as
  the last `qino build`.
- Docs pages, blog posts, `/docs` and `/blog` serve qino's page Markdown at their
  Markdown URL (`/docs/<slug>.md`, `/blog/<slug>.md`, `/docs.md`, `/blog.md`), or
  when `Accept` prefers `text/markdown`, through `negotiateMarkdown`. Their
  `pages`, with `markdownComponents` for `InstallBox` and `LinkGrid`, live
  in `qino/`, and each page advertises its Markdown URL with
  `<link rel="alternate">`. Every Markdown URL is prerendered, and stays out of
  the sitemap. On Cloudflare, the Worker negotiates; in `vite dev`, the routes
  do.
- `src/start.ts`'s request middlewares make HTML the fallback for an `Accept`
  that names neither HTML nor `*/*`, which TanStack Start would answer with
  406, and turn a 404 into qino's Markdown 404 when the request wants Markdown.
  They run in `vite dev` and during prerendering; the `tanstack-start` docs
  recipe quotes them.
- `src/recipes/nitro-on-vercel/` holds the tested source the `nitro-on-vercel`
  docs recipe quotes.
- `public/og.png` (1200×630), `public/favicon.svg` and `public/apple-touch-icon.png`
  are referenced from the root route. `apple-touch-icon.png` (270×270) is also
  the Organization's logo, so Google needs it at 112×112 or more.

Checks:

```sh
pnpm --filter website check-types
pnpm --filter website test
pnpm --filter website check-client-bundle    # after a build: qino stays out of the browser's assets
pnpm --filter website check-static-routes    # after a build: every static route has a prerendered file or a redirect
pnpm biome check .
```

Against a server, from the repository root:

```sh
apps/website/scripts/dev-server.sh start 3000                               # background dev server; `stop` ends it
apps/website/scripts/probe-page-markdown.sh --dev http://localhost:3000    # against that dev server
apps/website/scripts/dev-server.sh preview                                  # after a build: the Worker on :8787; `stop 8787` ends it
apps/website/scripts/dump-dom.sh <url>                                     # the DOM after scripts run; console messages on stderr
apps/website/scripts/probe-page-markdown.sh http://localhost:8787          # against the Worker, as on a deploy
apps/website/scripts/check-pages-hydrate.sh http://localhost:8787          # each kind of page still works once its scripts run
apps/website/scripts/preview-url.sh [ref]                                   # waits for a commit's Cloudflare deploy (HEAD's preview by default), prints its URL
apps/website/scripts/probe-page-markdown.sh <preview-url>                  # against a deploy
node apps/website/scripts/scan-agent-readiness.mjs <preview-url> /docs/guide/cli   # the three scanners' content checks
```
