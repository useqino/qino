import path from "node:path";

import type { Rolldown } from "tsdown";

/** vfile's subpath imports, whose `node` variants import Node built-ins. */
const NODE_VARIANTS = new Set(["#minpath", "#minproc", "#minurl"]);

/**
 * Bundles vfile's own browser variants of `path`, `process` and `url` in place
 * of its Node ones, so the Markdown parser runs where Node APIs don't. qino's
 * parser makes files without paths, which both variants handle the same.
 */
export function createVfileBrowserPlugin() {
  return {
    name: "qino:vfile-browser",
    resolveId(source, importer) {
      if (!NODE_VARIANTS.has(source) || !importer) return;
      const match = /^(.*[\\/]vfile)[\\/]lib[\\/]/u.exec(importer);
      if (!match?.[1]) return;
      return path.join(match[1], "lib", `${source.slice(1)}.browser.js`);
    },
  } satisfies Rolldown.Plugin;
}
