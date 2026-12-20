import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // Runs the server in workerd, for dev, prerendering and `vite preview`.
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: true,
        failOnError: true,
        // Author pages and Markdown URLs are left to the Worker, which renders
        // them on each request.
        filter: (page) =>
          !page.path.startsWith("/authors/") && !page.path.endsWith(".md"),
      },
    }),
    viteReact(),
  ],
});
