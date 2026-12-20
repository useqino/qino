import { initQino } from "@qino/cms";

export default initQino({
  contentFolder: "content",
  mediaFolder: "public",
  // Page Markdown makes links absolute against it. A placeholder, since the
  // example isn't deployed.
  siteUrl: "https://example.com",
  // The Worker has no filesystem: it reads the content snapshot `qino build`
  // writes. `qino build --watch` rewrites it in dev.
  contentSnapshot: () => import("./_generated/content-snapshot.js"),
  cli: { build: { contentSnapshot: true } },
  // Keeps built entries between page loads in dev. Under Vite, a rewritten
  // snapshot re-runs this file, so an edit starts the caches fresh. The qino
  // CLI loads this file outside Vite, where `import.meta.env` is undefined.
  incrementalEntries: import.meta.env?.DEV == true,
});
