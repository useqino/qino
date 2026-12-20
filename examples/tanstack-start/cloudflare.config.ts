import type { CloudflareConfig } from "@cloudflare/vite-plugin";

export default {
  worker: {
    name: "qino-example-tanstack-start",
    // From 2026-08-04, workerd turns on `nodejs_compat` by default. Start
    // needs it: TanStack Router's server rendering imports `node:stream`.
    // qino doesn't: `@qino/cms`'s `check-dist` bundles it for a platform
    // without Node APIs.
    compatibilityDate: "2026-12-08",
    entrypoint: "@tanstack/react-start/server-entry",
    // Prerendering writes `posts/hello-workerd/index.html`: serve it at
    // `/posts/hello-workerd`, the URL links use.
    assets: { htmlHandling: "drop-trailing-slash" },
  },
} satisfies CloudflareConfig;
