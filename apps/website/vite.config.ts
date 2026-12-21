import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { startStaticResultCollector } from "./build/start-static-result-collector.ts";
import { notFoundPages } from "./src/lib/not-found-pages.ts";
import { prerenderHeader } from "./src/lib/prerender-header.ts";
import { site } from "./src/lib/site.ts";
import { loadMarkdownPrerenderPages } from "./src/server/load-markdown-prerender-pages.ts";

export default defineConfig(async ({ command, mode }) => {
  // Read where qino finds `content/`, in the working directory: knip loads
  // this config as a build from the repo root, which has none.
  const building = command == "build" && existsSync("content");
  // Writes the static server function results the Worker sends while the
  // build prerenders, where the client build's files go.
  const collector = building
    ? await startStaticResultCollector(resolve("dist/client"))
    : "";

  return {
    server: { port: 3000 },
    resolve: { tsconfigPaths: true },
    ssr: { noExternal: ["@qino/cms"] },
    plugins: [
      tailwindcss(),
      // Runs the server in workerd, for dev, prerendering and `vite preview`,
      // with the Worker in `wrangler.jsonc`.
      mode != "test" && cloudflare({ viteEnvironment: { name: "ssr" } }),
      tanstackStart({
        pages: [
          // The not-found pages, at the `404.html` files the Worker serves. The
          // Worker answers them 200 to the prerenderer, which fails on a 404.
          ...notFoundPages.map((page) => ({
            path: page,
            prerender: { outputPath: `${page}.html` },
            // They answer 404 on a deploy: not pages for crawlers.
            sitemap: { exclude: true },
          })),
          // Every page's Markdown, which no link may reach: nothing serves a
          // Markdown URL the build didn't write.
          ...(building ? await loadMarkdownPrerenderPages() : []),
        ],
        prerender: {
          enabled: true,
          crawlLinks: true,
          failOnError: true,
          headers: { [prerenderHeader]: collector },
          // Skip duplicates of other pages: trailing slashes ("/blog/") and crawled
          // anchors ("/docs/guide/cli#media"), which would also race to write the
          // same file. Pages reach the sitemap before this filter runs, so exclude
          // skipped ones there too.
          filter: (page) => {
            const keep =
              page.path == "/" ||
              (!page.path.endsWith("/") && !page.path.includes("#"));
            if (!keep) page.sitemap = { exclude: true };
            return keep;
          },
          // Markdown URLs that links reach are crawled too; they're not pages.
          onSuccess: ({ page }) =>
            page.path.endsWith(".md")
              ? { sitemap: { exclude: true } }
              : undefined,
        },
        sitemap: { enabled: true, host: site.url },
        // The router plugin's default, except that a route's not-found component
        // ships in its main chunk: as a lazy chunk, it isn't loaded when a
        // prerendered not-found page hydrates, which then suspends and no longer
        // matches the HTML (React #418).
        router: {
          codeSplittingOptions: {
            defaultBehavior: [["component"], ["errorComponent"]],
          },
        },
      }),
      viteReact(),
    ],
  };
});
